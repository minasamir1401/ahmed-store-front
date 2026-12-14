'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import {
  Sparkles, Search, ShieldCheck, CheckCircle2, History,
  Settings, Edit2, X, Check, ArrowRight, Loader2, ArrowUpDown, RefreshCw, AlertCircle, Link2
} from 'lucide-react'
import { BACKEND_API } from '../admin-dashboard-utils'
import AdminLoginForm from '../components/AdminLoginForm'
import AdminImage from '../components/AdminImage'
import { useModal } from '@/context/ModalContext'
import SeoComparisonModal from './components/SeoComparisonModal'
import SeoSettingsModal from './components/SeoSettingsModal'
import SeoHistoryModal from './components/SeoHistoryModal'
import {
  ISSUE_FILTER_OPTIONS,
  hasSeoProblems,
  type AuditProductItem,
  type AuditSummary,
  type ProductSuggestionState,
  type SuggestionProposal,
  type SeoHistoryItem,
  type SeoSettingsState,
} from './types'

const BATCH_SIZE = 4

export default function SeoAuditorClient() {
  const { showAlert, showConfirm } = useModal()

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const [scanning, setScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState<{ active: boolean; current: number; total: number; label: string }>({
    active: false,
    current: 0,
    total: 0,
    label: '',
  })
  const [auditedAt, setAuditedAt] = useState<string | null>(null)
  const [summary, setSummary] = useState<AuditSummary | null>(null)
  const [items, setItems] = useState<AuditProductItem[]>([])

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [proposals, setProposals] = useState<Record<string, ProductSuggestionState>>({})

  const [searchQuery, setSearchQuery] = useState('')
  const [issueFilter, setIssueFilter] = useState('all')
  const [scoreFilter, setScoreFilter] = useState<'all' | 'excellent' | 'needs_improvement' | 'critical' | 'missing_seo'>('all')
  const [sortBy, setSortBy] = useState<'score' | 'title' | 'price'>('score')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [activeProductId, setActiveProductId] = useState<string | null>(null)
  const [busyProductId, setBusyProductId] = useState<string | null>(null)
  const [applyingBatch, setApplyingBatch] = useState(false)
  const [customUrlsText, setCustomUrlsText] = useState('')
  const [showCustomUrls, setShowCustomUrls] = useState(false)
  const stopBatchRef = useRef(false)
  const [bannerMessage, setBannerMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [seoSettings, setSeoSettings] = useState<SeoSettingsState | null>(null)
  const [savingSettings, setSavingSettings] = useState(false)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyItems, setHistoryItems] = useState<SeoHistoryItem[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [rollingBackId, setRollingBackId] = useState<string | null>(null)

  useEffect(() => {
    const verifySession = async () => {
      const token = sessionStorage.getItem('mithaly_admin_token') || localStorage.getItem('mithaly_admin_token')
      if (!token) {
        setAuthChecked(true)
        return
      }
      try {
        const res = await fetch(`${BACKEND_API}/api/admin/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok) {
          setAdminToken(token)
          setIsLoggedIn(true)
        }
      } catch {
        // Ignore silent session check network errors
      } finally {
        setAuthChecked(true)
      }
    }
    void verifySession()
  }, [])

  const fetchAdmin = async (path: string, init: RequestInit = {}) => {
    const token = adminToken || sessionStorage.getItem('mithaly_admin_token') || localStorage.getItem('mithaly_admin_token')
    if (!token) throw new Error('انتهت جلسة المسؤول')
    const res = await fetch(`${BACKEND_API}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init.headers || {}),
      },
    })
    if (res.status === 401) {
      setIsLoggedIn(false)
      setAdminToken(null)
      throw new Error('انتهت جلسة المسؤول، يرجى تسجيل الدخول مجدداً')
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
    return data
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch(`${BACKEND_API}/api/auth/admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const result = await res.json()
      if (res.ok && result.token) {
        sessionStorage.setItem('mithaly_admin_auth', 'true')
        sessionStorage.setItem('mithaly_admin_token', result.token)
        setAdminToken(result.token)
        setIsLoggedIn(true)
      } else {
        await showAlert(result.error || 'بيانات الدخول خاطئة', 'خطأ في تسجيل الدخول')
      }
    } catch {
      await showAlert('تعذر الاتصال بالخادم', 'خطأ')
    }
  }

  const handleFullScan = async () => {
    setScanning(true)
    setBannerMessage(null)
    setScanProgress({ active: true, current: 20, total: 100, label: 'جاري قراءة قاعدة بيانات المنتجات وتحليل التشابه...' })
    try {
      const data = await fetchAdmin('/api/admin/seo-auditor/scan', { method: 'POST', body: JSON.stringify({}) })
      setSummary(data.summary)
      setItems(Array.isArray(data.results) ? data.results : [])
      setAuditedAt(data.auditedAt || new Date().toISOString())
      setScanProgress({ active: false, current: 100, total: 100, label: 'اكتمل الفحص الشامل' })
    } catch (err: any) {
      setScanProgress({ active: false, current: 0, total: 0, label: '' })
      setBannerMessage({ type: 'error', text: err.message || 'فشل تشغيل الفحص الشامل' })
    } finally {
      setScanning(false)
    }
  }

  const loadSettings = async () => {
    try {
      const data = await fetchAdmin('/api/admin/seo-auditor/settings')
      setSeoSettings(data)
    } catch (err: any) {
      setBannerMessage({ type: 'error', text: err.message })
    }
  }

  const handleSaveSettings = async (payload: Partial<SeoSettingsState>) => {
    setSavingSettings(true)
    try {
      const res = await fetchAdmin('/api/admin/seo-auditor/settings', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setSeoSettings(res.settings)
      setBannerMessage({ type: 'success', text: res.message || 'تم حفظ إعدادات المزود والمفاتيح بنجاح' })
    } catch (err: any) {
      await showAlert(err.message || 'فشل حفظ الإعدادات', 'خطأ')
    } finally {
      setSavingSettings(false)
    }
  }

  const loadHistory = async () => {
    setLoadingHistory(true)
    try {
      const data = await fetchAdmin('/api/admin/seo-auditor/history?limit=80')
      setHistoryItems(Array.isArray(data.history) ? data.history : [])
    } catch (err: any) {
      setBannerMessage({ type: 'error', text: err.message })
    } finally {
      setLoadingHistory(false)
    }
  }

  const handleRollback = async (logId: string) => {
    const confirmed = await showConfirm(
      'هل أنت متأكد من استعادة بيانات SEO القديمة لهذا المنتج؟ سيتم تسجيل عملية الاستعادة في السجل.',
      'تأكيد الاستعادة'
    )
    if (!confirmed) return

    setRollingBackId(logId)
    try {
      const res = await fetchAdmin(`/api/admin/seo-auditor/rollback/${encodeURIComponent(logId)}`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
      setBannerMessage({ type: 'success', text: res.message || 'تمت استعادة البيانات القديمة بنجاح' })
      await loadHistory()
      if (items.length > 0) await handleFullScan()
    } catch (err: any) {
      await showAlert(err.message || 'تعذر استرجاع البيانات القديمة', 'خطأ')
    } finally {
      setRollingBackId(null)
    }
  }

  const generateSuggestionsForIds = async (targetIds: string[]) => {
    if (targetIds.length === 0) {
      await showAlert('حدد منتجاً واحداً على الأقل لإنشاء اقتراحات SEO.', 'تنبيه')
      return
    }
    stopBatchRef.current = false
    setBannerMessage(null)
    setScanProgress({
      active: true,
      current: 0,
      total: targetIds.length,
      label: `جاري تحليل الكلمات المفتاحية وبناء اقتراحات SEO على دفعات (0 / ${targetIds.length})...`,
    })

    let processed = 0
    try {
      for (let i = 0; i < targetIds.length; i += BATCH_SIZE) {
        if (stopBatchRef.current) break
        const chunk = targetIds.slice(i, i + BATCH_SIZE)
        const data = await fetchAdmin('/api/admin/seo-auditor/suggest', {
          method: 'POST',
          body: JSON.stringify({ productIds: chunk, customUrlsText }),
        })

        const incoming = Array.isArray(data.suggestions) ? data.suggestions : []
        setProposals((prev) => {
          const next = { ...prev }
          for (const s of incoming) {
            next[s.productId] = { ...s, status: 'ready' }
          }
          return next
        })

        processed += chunk.length
        setScanProgress({
          active: true,
          current: processed,
          total: targetIds.length,
          label: `جاري إنشاء الاقتراحات (${processed} / ${targetIds.length})...`,
        })
      }
      setBannerMessage({
        type: 'success',
        text: stopBatchRef.current
          ? `تم إيقاف التشغيل مؤقتاً بعد تجهيز ${processed} منتج للمراجعة.`
          : `تم إنشاء اقتراحات SEO لـ ${processed} منتج للمراجعة. لن يتم تعديل قاعدة البيانات قبل موافقتك الصريحة.`,
      })
    } catch (err: any) {
      setBannerMessage({ type: 'error', text: err.message || 'تعذر إكمال توليد الاقتراحات' })
    } finally {
      setScanProgress({ active: false, current: 0, total: 0, label: '' })
    }
  }

  const handleSaveDraft = (productId: string, edited: SuggestionProposal) => {
    setProposals((prev) => {
      const existing = prev[productId]
      return {
        ...prev,
        [productId]: {
          ...(existing || {
            searchMode: 'manual' as const,
            sourcesUsed: ['Manual Edit'],
            suggestionHash: '',
            internalLinks: [],
            research: {
              primaryKeyword: '',
              secondaryKeywords: [],
              longTailKeywords: [],
              searchIntent: 'تعديل يدوي',
              googleWebSuggestions: [],
              googleShoppingSuggestions: [],
              otherOpenSuggestions: [],
              realAutocompleteKeywords: [],
              competingCatalogPages: [],
              openWebReferences: [],
              serpCompetitors: [],
              relatedQuestions: [],
              searchSourcesUsed: [],
              dataSourceNote: 'تعديل يدوي مباشر قبل الاعتماد.',
            },
          }),
          suggestion: edited,
          status: 'edited',
        },
      }
    })
  }

  const applyApprovals = async (approvals: Array<{ productId: string; suggestion: SuggestionProposal; suggestionHash?: string }>) => {
    if (approvals.length === 0) {
      await showAlert('لا توجد اقتراحات جاهزة للاعتماد والحفظ.', 'تنبيه')
      return
    }

    const confirmed = await showConfirm(
      `سيتم حفظ واعتماد بيانات SEO الجديدة لـ ${approvals.length} منتج في قاعدة البيانات، مع الاحتفاظ بنسخة احتياطية كاملة لإمكانية التراجع. هل تريد المتابعة؟`,
      'تأكيد الاعتماد والحفظ'
    )
    if (!confirmed) return

    setApplyingBatch(true)
    setBannerMessage(null)
    try {
      const payload = approvals.map((a) => ({
        productId: a.productId,
        suggestionHash: a.suggestionHash,
        seoTitle: a.suggestion.seoTitle,
        seoTitleEn: a.suggestion.seoTitleEn,
        seoDesc: a.suggestion.seoDesc,
        seoDescEn: a.suggestion.seoDescEn,
        seoKeywords: a.suggestion.seoKeywords,
        seoKeywordsEn: a.suggestion.seoKeywordsEn,
        imageAlt: a.suggestion.imageAlt,
        ...(a.suggestion.needsDescUpdate !== false && a.suggestion.desc ? { desc: a.suggestion.desc } : {}),
        ...(a.suggestion.needsDescUpdate !== false && a.suggestion.descEn ? { descEn: a.suggestion.descEn } : {}),
        ...(a.suggestion.features ? { features: a.suggestion.features, featuresEn: a.suggestion.featuresEn } : {}),
        ...(a.suggestion.usage ? { usage: a.suggestion.usage, usageEn: a.suggestion.usageEn } : {}),
        ...(a.suggestion.ingredients ? { ingredients: a.suggestion.ingredients, ingredientsEn: a.suggestion.ingredientsEn } : {}),
        ...(a.suggestion.warnings ? { warnings: a.suggestion.warnings, warningsEn: a.suggestion.warningsEn } : {}),
        ...(a.suggestion.dosageCalculator ? { dosageCalculator: a.suggestion.dosageCalculator } : {}),
        ...(a.suggestion.faqs ? { faqs: a.suggestion.faqs } : {}),
      }))

      const res = await fetchAdmin('/api/admin/seo-auditor/apply', {
        method: 'POST',
        body: JSON.stringify({ approvals: payload }),
      })

      const appliedIds = new Set<string>((res.applied || []).map((x: any) => x.productId))
      setProposals((prev) => {
        const next = { ...prev }
        for (const id of appliedIds) {
          if (next[id]) next[id] = { ...next[id], status: 'approved' }
        }
        return next
      })

      setBannerMessage({
        type: res.failed?.length > 0 && res.applied?.length === 0 ? 'error' : 'success',
        text: `تم الحفظ بنجاح لـ ${res.applied?.length || 0} منتج${res.skipped?.length ? `، وتم تخطي ${res.skipped.length} بدون تغيير لمنع التكرار` : ''}${res.failed?.length ? `، وتعذر حفظ ${res.failed.length}` : ''}.`,
      })

      setActiveProductId(null)
      await handleFullScan()
    } catch (err: any) {
      setBannerMessage({ type: 'error', text: err.message || 'فشل حفظ التعديلات المعتمدة' })
    } finally {
      setApplyingBatch(false)
    }
  }

  const handleApproveOne = async (productId: string, edited: SuggestionProposal) => {
    setBusyProductId(productId)
    try {
      await applyApprovals([{
        productId,
        suggestion: edited,
        suggestionHash: proposals[productId]?.suggestionHash,
      }])
    } finally {
      setBusyProductId(null)
    }
  }

  const handleRejectOne = (productId: string) => {
    setProposals((prev) => {
      if (!prev[productId]) return prev
      return {
        ...prev,
        [productId]: { ...prev[productId], status: 'rejected' },
      }
    })
    if (activeProductId === productId) setActiveProductId(null)
  }

  const handleRegenerateOne = async (productId: string) => {
    setBusyProductId(productId)
    try {
      await generateSuggestionsForIds([productId])
    } finally {
      setBusyProductId(null)
    }
  }

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = items.filter((item) => {
      if (q) {
        const hay = `${item.title} ${item.titleEn} ${item.brandName} ${item.categoryName} ${item.id}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (issueFilter !== 'all' && !item.issueCodes.includes(issueFilter)) return false
      if (scoreFilter === 'excellent' && item.statusTier !== 'excellent') return false
      if (scoreFilter === 'needs_improvement' && item.statusTier !== 'needs_improvement') return false
      if (scoreFilter === 'critical' && item.score >= 50) return false
      if (scoreFilter === 'missing_seo' && !item.issueCodes.includes('missing_seo')) return false
      return true
    })

    list.sort((a, b) => {
      let cmp = 0
      if (sortBy === 'score') cmp = a.score - b.score
      else if (sortBy === 'price') cmp = (a.price || 0) - (b.price || 0)
      else cmp = a.title.localeCompare(b.title, 'ar')
      return sortDir === 'asc' ? cmp : -cmp
    })

    return list
  }, [items, searchQuery, issueFilter, scoreFilter, sortBy, sortDir])

  const problemItemsInView = useMemo(
    () => filteredItems.filter(hasSeoProblems),
    [filteredItems]
  )

  const problemItemsAll = useMemo(
    () => items.filter(hasSeoProblems),
    [items]
  )

  const handleSelectProblemItems = () => {
    const targetList = problemItemsInView.length > 0 ? problemItemsInView : problemItemsAll
    if (targetList.length === 0) {
      setSelectedIds(new Set())
      setBannerMessage({
        type: 'success',
        text: 'لا توجد منتجات بها مشاكل SEO فعلية حالياً — جميع المنتجات بحالة ممتازة.',
      })
      return
    }
    if (problemItemsInView.length === 0 && problemItemsAll.length > 0) {
      if (scoreFilter !== 'all') setScoreFilter('all')
      if (issueFilter !== 'all') setIssueFilter('all')
      if (searchQuery.trim()) setSearchQuery('')
    }
    setSelectedIds(new Set(targetList.map((i) => i.id)))
    setBannerMessage({
      type: 'success',
      text: `تم تحديد ${targetList.length} منتج به مشاكل SEO فعلية من أصل ${items.length}.`,
    })
  }

  const pendingApprovalsAll = useMemo(() => {
    return Object.entries(proposals)
      .filter(([, p]) => p.status === 'ready' || p.status === 'edited')
      .map(([productId, p]) => ({ productId, suggestion: p.suggestion, suggestionHash: p.suggestionHash }))
  }, [proposals])

  const pendingApprovalsSelected = useMemo(() => {
    return pendingApprovalsAll.filter((p) => selectedIds.has(p.productId))
  }, [pendingApprovalsAll, selectedIds])

  const missingSuggestionIds = useMemo(() => {
    return items
      .filter((item) => {
        const p = proposals[item.id]
        return !p || p.status === 'rejected'
      })
      .map((item) => item.id)
  }, [items, proposals])

  const activeProduct = useMemo(
    () => items.find((i) => i.id === activeProductId) || null,
    [items, activeProductId]
  )

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
      </div>
    )
  }

  if (!isLoggedIn) {
    return (
      <AdminLoginForm
        username={username}
        setUsername={setUsername}
        password={password}
        setPassword={setPassword}
        handleLogin={handleLogin}
      />
    )
  }

  const scoreBadgeClass = (score: number) => {
    if (score >= 85) return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    if (score >= 60) return 'bg-amber-100 text-amber-800 border-amber-200'
    return 'bg-red-100 text-red-700 border-red-200'
  }

  const proposalStatusBadge = (status?: string) => {
    switch (status) {
      case 'ready': return { text: 'جاهز للمراجعة', cls: 'bg-indigo-100 text-indigo-800' }
      case 'edited': return { text: 'معدّل يدوياً', cls: 'bg-purple-100 text-purple-800' }
      case 'approved': return { text: 'تمت الموافقة والحفظ', cls: 'bg-emerald-100 text-emerald-800' }
      case 'rejected': return { text: 'مرفوض', cls: 'bg-red-100 text-red-700' }
      default: return { text: 'لم يُنشأ', cls: 'bg-slate-100 text-slate-500' }
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20" dir="rtl">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-100 sticky top-0 z-30 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin?tab=products"
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1 text-xs font-black"
            >
              <ArrowRight size={16} />
              <span className="hidden sm:inline">العودة للمنتجات</span>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-indigo-600" />
                <h1 className="text-base sm:text-xl font-black text-slate-900">PRODUCT SEO AUDITOR & OPTIMIZER</h1>
              </div>
              <p className="text-[11px] font-bold text-slate-400">
                فحص وتحليل SEO المنتجات عبر بحث Google والمصادر المفتوحة المجانية (بدون AI أو مفاتيح مدفوعة) مع سجل تراجع
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(true)
                void loadSettings()
              }}
              className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Settings size={15} />
              <span>إعدادات بحث Google</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHistoryOpen(true)
                void loadHistory()
              }}
              className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <History size={15} />
              <span>سجل التعديلات والتراجع</span>
            </button>

            <button
              type="button"
              disabled={scanning}
              onClick={handleFullScan}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer"
            >
              {scanning ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              <span>بدء الفحص الشامل</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Status Banner */}
        {bannerMessage && (
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-black ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            <div className="flex items-center gap-2">
              {bannerMessage.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
              <span>{bannerMessage.text}</span>
            </div>
            <button type="button" onClick={() => setBannerMessage(null)} className="p-1 hover:opacity-70 cursor-pointer">
              <X size={15} />
            </button>
          </div>
        )}

        {/* Progress Bar */}
        {scanProgress.active && (
          <div className="bg-white rounded-2xl p-4 border border-indigo-100 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-indigo-900">
              <span className="flex items-center gap-2">
                <Loader2 size={15} className="animate-spin text-indigo-600" />
                {scanProgress.label}
              </span>
              <div className="flex items-center gap-2">
                <span className="tabular-nums">
                  {scanProgress.total > 0 ? `${Math.round((scanProgress.current / scanProgress.total) * 100)}%` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => { stopBatchRef.current = true }}
                  className="px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px] font-black cursor-pointer"
                >
                  إيقاف مؤقت
                </button>
              </div>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${scanProgress.total > 0 ? Math.min(100, Math.round((scanProgress.current / scanProgress.total) * 100)) : 35}%` }}
              />
            </div>
          </div>
        )}

        {/* 8 Summary Stat Cards */}
        {summary && (
          <section className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
            {[
              { label: 'إجمالي المنتجات', value: summary.totalProducts, cls: 'bg-white border-slate-100 text-slate-900' },
              { label: 'تم فحصها', value: summary.auditedProducts, cls: 'bg-white border-slate-100 text-indigo-700' },
              { label: 'منتجات ممتازة', value: summary.excellentProducts, cls: 'bg-emerald-50/70 border-emerald-100 text-emerald-800' },
              { label: 'تحتاج تحسيناً', value: summary.needsImprovementProducts, cls: 'bg-amber-50/70 border-amber-100 text-amber-800' },
              { label: 'بدون SEO', value: summary.missingSeoProducts, cls: 'bg-red-50/70 border-red-100 text-red-700' },
              { label: 'محتوى مكرر', value: summary.duplicateContentProducts, cls: 'bg-rose-50/70 border-rose-100 text-rose-700' },
              { label: 'عناوين ضعيفة', value: summary.weakTitleProducts, cls: 'bg-orange-50/70 border-orange-100 text-orange-700' },
              { label: 'تحتاج مراجعة', value: summary.needsReviewProducts, cls: 'bg-purple-50/70 border-purple-100 text-purple-800' },
            ].map((card, i) => (
              <div key={i} className={`rounded-2xl p-4 border shadow-sm space-y-1 ${card.cls}`}>
                <span className="text-[11px] font-bold opacity-75 block">{card.label}</span>
                <span className="text-2xl font-black tabular-nums block">{card.value}</span>
              </div>
            ))}
          </section>
        )}

        {/* Empty / Initial Call-to-action */}
        {!summary && !scanning && (
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-10 sm:p-14 text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <Sparkles size={30} />
            </div>
            <div className="max-w-xl mx-auto space-y-2">
              <h2 className="text-xl font-black text-slate-900">ابدأ الفحص الذكي الشامل لجميع منتجات المتجر</h2>
              <p className="text-xs sm:text-sm font-bold text-slate-500 leading-relaxed">
                سيقوم النظام بفحص جميع المنتجات في قاعدة البيانات عبر 16 معيار SEO تقني، واكتشاف المنتجات المتشابهة بذكاء دون الخلط بين الأحجام والتركيزات، دون تعديل أي بيانات تلقائياً.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFullScan}
              className="px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black inline-flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer"
            >
              <Search size={18} />
              <span>بدء الفحص الشامل</span>
            </button>
          </div>
        )}

        {/* Controls + Filter + Batch Toolbar */}
        {items.length > 0 && (
          <>
            <section className="bg-white rounded-3xl border border-slate-100 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Selection Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set(filteredItems.map((i) => i.id)))}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer"
                  >
                    تحديد الكل ({filteredItems.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectProblemItems}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-black cursor-pointer"
                  >
                    تحديد المنتجات التي بها مشاكل فقط ({problemItemsInView.length > 0 ? problemItemsInView.length : problemItemsAll.length})
                  </button>
                  {selectedIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-black cursor-pointer"
                    >
                      إلغاء التحديد ({selectedIds.size})
                    </button>
                  )}
                </div>

                {/* Optimize & Approve Batch CTAs */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedIds.size === 0 || scanProgress.active}
                    onClick={() => void generateSuggestionsForIds(Array.from(selectedIds))}
                    className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 text-white text-xs font-black flex items-center gap-2 shadow-md shadow-indigo-600/15 cursor-pointer"
                  >
                    <Sparkles size={15} />
                    <span>إنشاء اقتراحات SEO محسّنة ({selectedIds.size})</span>
                  </button>

                  <button
                    type="button"
                    disabled={missingSuggestionIds.length === 0 || scanProgress.active}
                    onClick={() => void generateSuggestionsForIds(missingSuggestionIds)}
                    className="px-4 py-2.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 disabled:opacity-45 text-indigo-700 text-xs font-black flex items-center gap-1.5 border border-indigo-200 cursor-pointer"
                  >
                    <Sparkles size={14} />
                    <span>إنشاء للمنتجات بدون اقتراح ({missingSuggestionIds.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCustomUrls((prev) => !prev)}
                    className={`px-3.5 py-2.5 rounded-2xl border text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      showCustomUrls || customUrlsText.trim()
                        ? 'bg-sky-50 border-sky-200 text-sky-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Link2 size={14} />
                    <span>روابط مرجعية اختيارية</span>
                  </button>

                  <button
                    type="button"
                    disabled={pendingApprovalsSelected.length === 0 || applyingBatch}
                    onClick={() => void applyApprovals(pendingApprovalsSelected)}
                    className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check size={15} />
                    <span>الموافقة على المنتجات المحددة ({pendingApprovalsSelected.length})</span>
                  </button>

                  <button
                    type="button"
                    disabled={pendingApprovalsAll.length === 0 || applyingBatch}
                    onClick={() => void applyApprovals(pendingApprovalsAll)}
                    className="px-4 py-2.5 rounded-2xl bg-emerald-900 hover:bg-emerald-800 disabled:opacity-45 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck size={15} />
                    <span>الموافقة على جميع الاقتراحات ({pendingApprovalsAll.length})</span>
                  </button>
                </div>
              </div>

              {showCustomUrls && (
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <label className="block text-[11px] font-black text-slate-600">
                    روابط مرجعية أو منافسة اختيارية (رابط في كل سطر — يُستخدم فقط كمرجع مساعد مع جوجل والمصادر الموثوقة)
                  </label>
                  <textarea
                    value={customUrlsText}
                    onChange={(e) => setCustomUrlsText(e.target.value)}
                    rows={2}
                    dir="ltr"
                    placeholder="https://example.com/product-page"
                    className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              )}

              {/* Search, Filters & Sort */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
                <div className="lg:col-span-2 flex items-center gap-2 bg-slate-50 border border-slate-200/70 rounded-2xl px-3.5 py-2.5">
                  <Search size={15} className="text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث باسم المنتج أو البراند أو التصنيف..."
                    className="bg-transparent text-xs font-bold text-slate-700 w-full outline-none"
                  />
                </div>

                <select
                  value={issueFilter}
                  onChange={(e) => setIssueFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200/70 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
                >
                  {ISSUE_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>

                <select
                  value={scoreFilter}
                  onChange={(e) => setScoreFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200/70 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
                >
                  <option value="all">جميع التقييمات (متوسط {summary?.averageScore}/100)</option>
                  <option value="excellent">ممتاز (85–100)</option>
                  <option value="needs_improvement">يحتاج تحسيناً (50–84)</option>
                  <option value="critical">حرج (أقل من 50)</option>
                  <option value="missing_seo">بدون SEO بالكامل</option>
                </select>

                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="flex-1 bg-slate-50 border border-slate-200/70 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="score">فرز حسب درجة SEO</option>
                    <option value="title">فرز حسب الاسم</option>
                    <option value="price">فرز حسب السعر</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                    className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    title="عكس الترتيب"
                  >
                    <ArrowUpDown size={15} />
                  </button>
                </div>
              </div>

              {auditedAt && (
                <div className="text-[11px] font-bold text-slate-400">
                  آخر فحص شامل: {new Date(auditedAt).toLocaleString('ar-EG')} — المعروض: {filteredItems.length} من {items.length} منتج
                </div>
              )}
            </section>

            {/* Desktop Table */}
            <section className="hidden lg:block bg-white rounded-3xl border border-slate-100 shadow-sm overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-black text-slate-500">
                    <th className="p-4 w-12">
                      <input
                        type="checkbox"
                        checked={filteredItems.length > 0 && filteredItems.every((i) => selectedIds.has(i.id))}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds(new Set(filteredItems.map((i) => i.id)))
                          else setSelectedIds(new Set())
                        }}
                        className="w-4 h-4 accent-emerald-600 cursor-pointer"
                      />
                    </th>
                    <th className="p-4">المنتج والتصنيف</th>
                    <th className="p-4 w-28 text-center">التقييم</th>
                    <th className="p-4">المشاكل المكتشفة وأسباب التقييم</th>
                    <th className="p-4 w-44">التشابه الذكي</th>
                    <th className="p-4 w-40">حالة الاقتراح</th>
                    <th className="p-4 w-56 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredItems.map((item) => {
                    const propState = proposals[item.id]
                    const statusBadge = proposalStatusBadge(propState?.status)
                    const dupCount = item.similarProducts.filter(
                      (s) => s.relationType === 'potential_duplicate' || s.tag === 'duplicate_warning' || s.duplicateWarning
                    ).length
                    const variantCount = item.similarProducts.filter((s) => s.relationType === 'variant_difference').length

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(item.id)}
                            onChange={(e) => {
                              const next = new Set(selectedIds)
                              if (e.target.checked) next.add(item.id)
                              else next.delete(item.id)
                              setSelectedIds(next)
                            }}
                            className="w-4 h-4 accent-emerald-600 cursor-pointer"
                          />
                        </td>
                        <td className="p-4 max-w-xs">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0">
                              <AdminImage src={item.image} alt={item.title} className="w-full h-full object-contain" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-black text-slate-800 line-clamp-2">{item.title}</p>
                              <div className="flex items-center gap-2 mt-1 text-[10px] font-bold text-slate-400">
                                <span>{item.brandName || 'بدون براند'}</span>
                                <span>·</span>
                                <span>{item.categoryName}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-black border tabular-nums ${scoreBadgeClass(item.score)}`}>
                            {item.score}/100
                          </span>
                        </td>
                        <td className="p-4 max-w-sm">
                          {item.issues.length === 0 ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-black text-[11px]">
                              <CheckCircle2 size={14} /> لا توجد مشاكل جوهرية
                            </span>
                          ) : (
                            <div className="space-y-1">
                              <div className="flex flex-wrap gap-1">
                                {item.issues.slice(0, 3).map((iss, idx) => (
                                  <span
                                    key={idx}
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                      iss.severity === 'critical'
                                        ? 'bg-red-50 text-red-700'
                                        : iss.severity === 'high'
                                          ? 'bg-amber-50 text-amber-800'
                                          : 'bg-slate-100 text-slate-600'
                                    }`}
                                    title={iss.message}
                                  >
                                    {iss.area}
                                  </span>
                                ))}
                                {item.issues.length > 3 && (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-600">
                                    +{item.issues.length - 3}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] font-medium text-slate-500 line-clamp-1">{item.issues[0].message}</p>
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          {item.similarProducts.length === 0 ? (
                            <span className="text-[11px] font-bold text-slate-400">فريد في الكتالوج</span>
                          ) : (
                            <div className="space-y-1 text-[10px] font-black">
                              {dupCount > 0 && (
                                <span className="block px-2 py-0.5 rounded-full bg-red-50 text-red-700 w-fit">
                                  {dupCount} تطابق محتمل
                                </span>
                              )}
                              {variantCount > 0 && (
                                <span className="block px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 w-fit">
                                  {variantCount} تركيز/حجم مختلف
                                </span>
                              )}
                              {dupCount === 0 && variantCount === 0 && (
                                <span className="block px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 w-fit">
                                  {item.similarProducts.length} مشابه ذو صلة
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black ${statusBadge.cls}`}>
                            {statusBadge.text}
                          </span>
                          {propState?.projectedAudit && (
                            <span className="block mt-1 text-[10px] font-black text-indigo-700 tabular-nums">
                              متوقع: {propState.projectedAudit.score}/100
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setActiveProductId(item.id)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 size={12} />
                              <span>فحص / مقارنة</span>
                            </button>

                            {(propState?.status === 'ready' || propState?.status === 'edited') && (
                              <button
                                type="button"
                                disabled={busyProductId === item.id}
                                onClick={() => void handleApproveOne(item.id, propState.suggestion)}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                                title="موافقة وحفظ"
                              >
                                <Check size={13} />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={busyProductId === item.id}
                              onClick={() => void handleRegenerateOne(item.id)}
                              className="p-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer disabled:opacity-50"
                              title="إنشاء / إعادة إنشاء اقتراح"
                            >
                              {busyProductId === item.id ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </section>

            {/* Mobile Cards */}
            <section className="lg:hidden space-y-3">
              {filteredItems.map((item) => {
                const propState = proposals[item.id]
                const statusBadge = proposalStatusBadge(propState?.status)
                return (
                  <div key={item.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(item.id)}
                        onChange={(e) => {
                          const next = new Set(selectedIds)
                          if (e.target.checked) next.add(item.id)
                          else next.delete(item.id)
                          setSelectedIds(next)
                        }}
                        className="mt-1 w-4 h-4 accent-emerald-600 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${scoreBadgeClass(item.score)}`}>
                            {item.score}/100
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {propState?.projectedAudit && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 tabular-nums">
                                متوقع: {propState.projectedAudit.score}/100
                              </span>
                            )}
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${statusBadge.cls}`}>
                              {statusBadge.text}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-black text-slate-900">{item.title}</p>
                        {item.issues[0] && (
                          <p className="text-[11px] font-bold text-slate-500">{item.issues[0].message}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setActiveProductId(item.id)}
                        className="flex-1 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-black"
                      >
                        مقارنة وتعديل
                      </button>
                      <button
                        type="button"
                        disabled={busyProductId === item.id}
                        onClick={() => void handleRegenerateOne(item.id)}
                        className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-black"
                      >
                        توليد
                      </button>
                      {(propState?.status === 'ready' || propState?.status === 'edited') && (
                        <button
                          type="button"
                          onClick={() => void handleApproveOne(item.id, propState.suggestion)}
                          className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black"
                        >
                          موافقة
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </section>
          </>
        )}
      </main>

      {activeProduct && (
        <SeoComparisonModal
          key={`${activeProduct.id}-${proposals[activeProduct.id]?.suggestionHash || 'raw'}`}
          product={activeProduct}
          proposalState={proposals[activeProduct.id]}
          onClose={() => setActiveProductId(null)}
          onSaveDraft={handleSaveDraft}
          onApproveOne={handleApproveOne}
          onRejectOne={handleRejectOne}
          onRegenerateOne={handleRegenerateOne}
          isBusy={Boolean(applyingBatch || busyProductId === activeProduct.id)}
        />
      )}

      {settingsOpen && (
        <SeoSettingsModal
          key={JSON.stringify(seoSettings || {})}
          open={settingsOpen}
          initialSettings={seoSettings}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveSettings}
          saving={savingSettings}
        />
      )}

      <SeoHistoryModal
        open={historyOpen}
        history={historyItems}
        loading={loadingHistory}
        rollingBackId={rollingBackId}
        onClose={() => setHistoryOpen(false)}
        onRollback={handleRollback}
      />
    </div>
  )
}
