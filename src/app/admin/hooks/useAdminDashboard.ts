import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useModal } from '@/context/ModalContext'
import {
  ADMIN_TABS,
  BACKEND_API,
  DEFAULT_CATEGORIES,
  DEFAULT_DOSAGE_CALCULATOR,
  mergeAutofillSizes,
  readProductSpecifications,
  parseAIJSON
} from '../admin-dashboard-utils'
import { parseImageList, serializeImageList } from '@/lib/product-images'
import { readBackupFile } from '@/lib/backup-download'
import { getExcelImportFileError, importExcelFile, waitForExcelImportJob } from '@/lib/excel-import'

type AIProvider = 'openrouter' | 'apifree'

const PRODUCTS_PAGE_SIZE = 25
const PRODUCTS_VIEW_KEY = 'mithaly_admin_products_view'
const parseProductsPage = (value: string | null) => {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1
}

export function useAdminDashboard() {
  const searchParams = useSearchParams()
  const adminSearch = searchParams.toString()
  const { showAlert, showConfirm } = useModal()
  const AI_MAX_TOKENS = {
    productFill: 4000,
    seo: 4000,
    tip: 1000
  }

  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [activeTab, setActiveTab] = useState('products')
  const hasOpenedModalInSessionRef = useRef(false)
  const processedSearchRef = useRef<string | null>(null)
  const itemRequestRef = useRef(0)
  const productUploadActiveRef = useRef(false)
  const dataRequestRef = useRef(0)
  const productsViewInitializedRef = useRef(false)
  const productsViewRef = useRef({ page: 1, query: '' })
  const [productsPage, setProductsPage] = useState(1)
  const [productsTotal, setProductsTotal] = useState(0)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [data, setData] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>(DEFAULT_CATEGORIES)
  const [brands, setBrands] = useState<any[]>([])
  const [productsList, setProductsList] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [isAILoading, setIsAILoading] = useState(false)
  const [isSEOLoading, setIsSEOLoading] = useState(false)
  const [isTranslatingLoading, setIsTranslatingLoading] = useState(false)
  const [rowSeoLoading, setRowSeoLoading] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [brandUploading, setBrandUploading] = useState(false)
  const [backupLoading, setBackupLoading] = useState(false)
  const [backupTypeLoading, setBackupTypeLoading] = useState<'data' | 'full' | null>(null)
  const [backupJob, setBackupJob] = useState<{
    id: string
    type: 'data' | 'full'
    status: 'building' | 'ready' | 'failed'
    filesProcessed: number
    totalFiles: number
    bytesWritten: number
    totalBytes: number
    filename: string
    downloadUrl: string | null
    error: string | null
  } | null>(null)
  const [restoreLoading, setRestoreLoading] = useState(false)
  const [cleanLoading, setCleanLoading] = useState(false)
  const [excelImporting, setExcelImporting] = useState(false)
  const [excelImportJobId, setExcelImportJobId] = useState<string | null>(null)
  const excelImportActiveRef = useRef(false)
  const [aiProvider, setAiProvider] = useState<AIProvider>('openrouter')

  const handleAiProviderChange = (provider: AIProvider) => {
    setAiProvider(provider)
    localStorage.setItem('mithaly_ai_provider', provider)
    addLog(`تم تغيير مزود الذكاء الاصطناعي إلى ${provider === 'apifree' ? 'APIFreeLLM' : 'OpenRouter'}`)
  }

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [formData, setFormData] = useState<any>({})
  const [supplementFactsList, setSupplementFactsList] = useState<any[]>([])
  const [sizesPricesList, setSizesPricesList] = useState<any[]>([])
  const [productSpecsObj, setProductSpecsObj] = useState<any>({})
  const [keyInfoObj, setKeyInfoObj] = useState<any>({})
  const [certificationsObj, setCertificationsObj] = useState<any>({})
  const [dosageCalculatorObj, setDosageCalculatorObj] = useState<any>(DEFAULT_DOSAGE_CALCULATOR)
  const [faqsList, setFaqsList] = useState<any[]>([])
  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalBrands: 0,
    totalCategories: 0,
    pendingOrders: 0
  })
  const [brandSearch, setBrandSearch] = useState('')
  const [showBrandSuggestions, setShowBrandSuggestions] = useState(false)
  const [searchQuery, setSearchQueryValue] = useState('')
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [whatsappStatus, setWhatsappStatus] = useState<any>({ status: 'disconnected', qr: '' })
  const [wsLoading, setWsLoading] = useState(false)
  const [adminEmail, setAdminEmail] = useState('')
  const [adminName, setAdminName] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [resendApiKey, setResendApiKey] = useState('')
  const [fromEmail, setFromEmail] = useState('orders@the-vitahub.com')
  const [fromName, setFromName] = useState('The VitaHub')
  const [whatsappNumber, setWhatsappNumber] = useState('01201450111')
  const [receivingNumber, setReceivingNumber] = useState('01009596452')
  const [adminNotificationEmail, setAdminNotificationEmail] = useState('the.vitaminshub@gmail.com')
  const [shippingRates, setShippingRates] = useState('{}')
  const [returnPolicy, setReturnPolicy] = useState('')

  const [testRecipient, setTestRecipient] = useState('')
  const [testEmailLoading, setTestEmailLoading] = useState(false)
  const testEmailActiveRef = useRef(false)
  const [settingsSaveLoading, setSettingsSaveLoading] = useState(false)
  const [logs, setLogs] = useState<string[]>([])
  const [selectedOrderForWaybill, setSelectedOrderForWaybill] = useState<any>(null)
  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<any>(null)

  const mainFileInputRef = useRef<HTMLInputElement>(null)
  const galleryFileInputRef = useRef<HTMLInputElement>(null)
  const brandLogoRef = useRef<HTMLInputElement>(null)
  const excelInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setExcelImportJobId(sessionStorage.getItem('mithaly_excel_import_job'))
  }, [])

  const addLog = (msg: string) => setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev].slice(0, 4))

  const getStoredAdminToken = () => {
    if (typeof window === 'undefined') return null
    return sessionStorage.getItem('mithaly_admin_token') || localStorage.getItem('mithaly_admin_token')
  }

  const clearAdminSession = () => {
    const currentToken = adminToken || getStoredAdminToken()
    if (currentToken) {
      fetch(`${BACKEND_API}/api/auth/admin-logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentToken}`
        }
      }).catch(() => {})
    }
    setIsLoggedIn(false)
    setAdminToken(null)
    sessionStorage.removeItem('mithaly_admin_auth')
    sessionStorage.removeItem('mithaly_admin_token')
    localStorage.removeItem('mithaly_admin_auth')
    localStorage.removeItem('mithaly_admin_token')
  }

  const splitLocalizedText = (value: any) => {
    if (typeof value !== 'string') return { ar: value || '', en: '' }
    const trimmed = value.trim()
    if (!trimmed.startsWith('{')) return { ar: value, en: '' }
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && typeof parsed === 'object' && ('ar' in parsed || 'en' in parsed)) {
        return { ar: parsed.ar || '', en: parsed.en || '' }
      }
    } catch {
      // Keep original value if it is not a bilingual JSON string.
    }
    return { ar: value, en: '' }
  }

  const normalizeProductTranslations = (item: any) => {
    const title = splitLocalizedText(item.title)
    const desc = splitLocalizedText(item.desc)
    const features = splitLocalizedText(item.features)
    const usage = splitLocalizedText(item.usage)
    const ingredients = splitLocalizedText(item.ingredients)
    const warnings = splitLocalizedText(item.warnings)
    const disclaimer = splitLocalizedText(item.disclaimer)
    const seoKeywords = splitLocalizedText(item.seoKeywords)
    const seoDesc = splitLocalizedText(item.seoDesc)

    return {
      ...item,
      title: title.ar,
      titleEn: item.titleEn || title.en || '',
      desc: desc.ar,
      descEn: item.descEn || desc.en || '',
      features: features.ar,
      featuresEn: item.featuresEn || features.en || '',
      usage: usage.ar,
      usageEn: item.usageEn || usage.en || '',
      directions: item.directions || usage.ar || '',
      ingredients: ingredients.ar,
      ingredientsEn: item.ingredientsEn || ingredients.en || '',
      warnings: warnings.ar,
      warningsEn: item.warningsEn || warnings.en || '',
      disclaimer: disclaimer.ar,
      disclaimerEn: item.disclaimerEn || disclaimer.en || '',
      seoKeywords: seoKeywords.ar,
      seoKeywordsEn: item.seoKeywordsEn || seoKeywords.en || '',
      seoDesc: seoDesc.ar,
      seoDescEn: item.seoDescEn || seoDesc.en || ''
    }
  }

  const mergeSeoKeywords = (currentKeywords = '', newKeywords = '') => {
    const seen = new Set<string>()
    return [currentKeywords, newKeywords]
      .flatMap(value => value.split(/[،,]/))
      .map(value => value.trim())
      .filter(value => {
        if (!value) return false
        const normalized = value.toLowerCase()
        if (seen.has(normalized)) return false
        seen.add(normalized)
        return true
      })
      .join(', ')
  }

  const appendSeoText = (currentText = '', newText = '') => {
    const current = currentText.trim()
    const next = newText.trim()
    if (!next) return current
    if (!current) return next
    if (current.toLowerCase().includes(next.toLowerCase())) return current
    return `${current}\n\n${next}`
  }

  const getAuthHeaders = (contentType: string | null = 'application/json') => {
    const token = adminToken || getStoredAdminToken()
    const headers: any = {}
    if (contentType) headers['Content-Type'] = contentType
    if (token) headers['Authorization'] = `Bearer ${token}`
    return headers
  }

  const fetchWithAdminAuth = async (url: string, init: RequestInit = {}, contentType: string | null = 'application/json') => {
    const token = adminToken || getStoredAdminToken()
    if (!token) {
      clearAdminSession()
      throw new Error('يجب تسجيل الدخول كمسؤول أولاً')
    }

    const headers = new Headers(getAuthHeaders(contentType))
    new Headers(init.headers).forEach((value, key) => headers.set(key, value))

    try {
      const res = await fetch(url, { ...init, headers })
      if (res.status === 401) {
        clearAdminSession()
        await showAlert('انتهت جلسة المسؤول. سجل الدخول مرة أخرى ثم أعد إكمال طلبك.', 'انتهت الجلسة')
        const error = new Error('انتهت جلسة المسؤول')
          ; (error as any).isAdminUnauthorized = true
        throw error
      }
      return res
    } catch (err: any) {
      if (err.isAdminUnauthorized) throw err
      if (err.name === 'TypeError' || err.message?.includes('Failed to fetch')) {
        throw new Error('تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وتوفر الخدمة؛ قد يكون الطلب محجوباً بواسطة المتصفح أو أداة حظر الإعلانات.')
      }
      throw err
    }
  }

  const fetchWhatsappStatus = async () => {
    try {
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/whatsapp/status?t=${Date.now()}`)
      if (res.ok) setWhatsappStatus(await res.json())
    } catch (err) {
      console.error('Error fetching WhatsApp status:', err)
    }
  }

  const fetchStats = async () => {
    try {
      const [ordRes, prodRes, brandRes, catRes] = await Promise.all([
        fetchWithAdminAuth(`${BACKEND_API}/api/orders?t=${Date.now()}`),
        fetch(`${BACKEND_API}/api/products?page=1&limit=1&t=${Date.now()}`),
        fetch(`${BACKEND_API}/api/brands?t=${Date.now()}`),
        fetch(`${BACKEND_API}/api/categories?t=${Date.now()}`)
      ])

      let ords: any[] = []
      let productsTotal = 0
      let bnds: any[] = []
      let cats: any[] = []

      if (ordRes.ok) ords = await ordRes.json()
      if (prodRes.ok) {
        const products = await prodRes.json()
        productsTotal = products.total || 0
      }
      if (brandRes.ok) bnds = await brandRes.json()
      if (catRes.ok) cats = await catRes.json()

      const sales = ords.reduce((acc: number, o: any) => acc + (o.status === 'delivered' ? o.total : 0), 0)
      const pending = ords.filter((o: any) => o.status === 'pending').length

      setStats({
        totalSales: sales,
        totalOrders: ords.length,
        totalProducts: productsTotal,
        totalBrands: bnds.length,
        totalCategories: cats.length,
        pendingOrders: pending
      })
    } catch (err) {
      console.error('Error fetching stats:', err)
    }
  }

  const fetchMeta = async () => {
    try {
      addLog('جاري تحديث البيانات...')
      const [catRes, brandRes, prodRes] = await Promise.all([
        fetch(`${BACKEND_API}/api/categories?t=${Date.now()}`),
        fetch(`${BACKEND_API}/api/brands?t=${Date.now()}`),
        activeTab === 'products' ? Promise.resolve(null) : fetch(`${BACKEND_API}/api/products?t=${Date.now()}`)
      ])

      if (catRes.ok) {
        const cats = await catRes.json()
        setCategories(Array.isArray(cats) ? cats : [])
        addLog(`تم تحميل ${Array.isArray(cats) ? cats.length : 0} قسم`)
      }
      if (brandRes.ok) {
        const bnds = await brandRes.json()
        setBrands(Array.isArray(bnds) ? bnds : [])
        addLog(`تم تحميل ${Array.isArray(bnds) ? bnds.length : 0} ماركة`)
      }
      if (prodRes?.ok) {
        const prods = await prodRes.json()
        setProductsList(Array.isArray(prods) ? prods : [])
        addLog(`تم تحميل ${Array.isArray(prods) ? prods.length : 0} منتج`)
      }
    } catch (err: any) {
      addLog(`خطأ في البيانات الأساسية: ${err.message}`)
    }
  }

  const fetchData = async () => {
    if (!isLoggedIn) return
    if (activeTab === 'products' && (!productsViewInitializedRef.current
      || productsPage !== productsViewRef.current.page || searchQuery !== productsViewRef.current.query)) return
    const requestId = ++dataRequestRef.current
    if (activeTab === 'whatsapp' || activeTab === 'admin-settings') {
      setLoading(true)
      try {
        const [profileRes, settingsRes] = await Promise.all([
          fetchWithAdminAuth(`${BACKEND_API}/api/admin/profile?t=${Date.now()}`),
          fetchWithAdminAuth(`${BACKEND_API}/api/admin/settings?t=${Date.now()}`)
        ])

        if (profileRes.ok) {
          const json = await profileRes.json()
          setAdminEmail(json.email || '')
          setAdminName(json.name || '')
          setAdminPassword('')
        }

        if (settingsRes.ok) {
          const json = await settingsRes.json()
          if (json.resend_api_key !== undefined) setResendApiKey(json.resend_api_key)
          if (json.from_email !== undefined) setFromEmail(json.from_email)
          if (json.from_name !== undefined) setFromName(json.from_name)
          if (json.whatsapp_number !== undefined) setWhatsappNumber(json.whatsapp_number)
          if (json.receiving_number !== undefined) setReceivingNumber(json.receiving_number)
          if (json.admin_notification_email !== undefined) setAdminNotificationEmail(json.admin_notification_email)
          if (json.shipping_rates !== undefined) setShippingRates(json.shipping_rates)
          if (json.return_policy !== undefined) setReturnPolicy(json.return_policy)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
      return
    }

    setLoading(true)
    try {
      const endpoint = ADMIN_TABS.find(t => t.id === activeTab)?.endpoint
      addLog(`جاري طلب ${endpoint}...`)
      const params = new URLSearchParams({ t: String(Date.now()) })
      if (activeTab === 'products') {
        params.set('page', String(productsPage))
        params.set('limit', String(PRODUCTS_PAGE_SIZE))
        params.set('full', 'true')
        if (searchQuery.trim()) params.set('q', searchQuery.trim())
      }
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/${endpoint}?${params}`)
      if (!res.ok) throw new Error(`Status ${res.status}`)
      const json = await res.json()
      if (dataRequestRef.current !== requestId) return
      if (activeTab === 'products') {
        if (!Array.isArray(json.items) || !Number.isSafeInteger(json.total) || json.total < 0) {
          throw new Error('استجابة قائمة المنتجات غير صالحة')
        }
        setProductsTotal(json.total)
        const lastPage = Math.max(1, Math.ceil(json.total / PRODUCTS_PAGE_SIZE))
        if (productsPage > lastPage) {
          setProductsPage(lastPage)
          const current = new URLSearchParams(window.location.search)
          syncAdminUrl('products', current.get('edit'), current.get('new') === '1', true, { page: lastPage, query: searchQuery })
          return
        }
        setData(json.items)
      } else if (activeTab === 'hero') {
        setFormData(json)
        setData([json])
      } else {
        setData(Array.isArray(json) ? json : [])
      }
      addLog('تم جلب البيانات بنجاح')
      fetchStats()
    } catch (err: any) {
      if (dataRequestRef.current !== requestId) return
      console.error('Fetch error:', err)
      addLog(`خطأ: ${err.message}`)
    } finally {
      if (dataRequestRef.current === requestId) setLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch(BACKEND_API + '/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const result = await res.json()
      if (res.ok && result.token) {
        setIsLoggedIn(true)
        setAdminToken(result.token)
        sessionStorage.setItem('mithaly_admin_auth', 'true')
        sessionStorage.setItem('mithaly_admin_token', result.token)
        localStorage.removeItem('mithaly_admin_auth')
        localStorage.removeItem('mithaly_admin_token')
        addLog('تم تسجيل الدخول كمسؤول بنجاح')
      } else {
        await showAlert(result.error || 'بيانات الدخول خاطئة', 'خطأ في تسجيل الدخول')
      }
    } catch (err: any) {
      await showAlert('حدث خطأ في الاتصال بالخادم: ' + err.message, 'خطأ في الاتصال')
    }
  }

  const handleLogout = () => {
    clearAdminSession()
  }

  const handleDelete = async (id: string) => {
    if (!(await showConfirm('هل أنت متأكد من الحذف؟', 'تأكيد الحذف'))) return
    try {
      const endpoint = ADMIN_TABS.find(t => t.id === activeTab)?.endpoint
      await fetchWithAdminAuth(`${BACKEND_API}/api/${endpoint}/${id}`, { method: 'DELETE' })
      fetchData()
    } catch (err) {
      console.error(err)
    }
  }

  const handleShipToAramex = async (id: string) => {
    if (!(await showConfirm('هل تريد إرسال هذا الطلب لشركة أورابيكس (Aramex)؟', 'تأكيد الشحن'))) return
    addLog('جاري إرسال الطلب لشركة الشحن...')
    try {
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/orders/${id}/ship`, { method: 'POST' })
      const json = await res.json()
      if (res.ok) {
        await showAlert(`تم الإرسال بنجاح! رقم التتبع: ${json.trackingNumber}`, 'شحن ناجح')
        addLog(`تم الشحن: ${json.trackingNumber}`)
        fetchData()
      } else {
        await showAlert('فشل الإرسال: ' + json.error, 'خطأ في الشحن')
      }
    } catch (err: any) {
      await showAlert('خطأ: ' + err.message, 'خطأ')
    }
  }

  const handleWhatsappLogout = async () => {
    if (!(await showConfirm('هل أنت متأكد من تسجيل الخروج من واتساب؟ سيتوقف إرسال الرسائل وتنبيهات الطلبات حتى تقوم بربط الحساب مرة أخرى.', 'تسجيل خروج واتساب'))) return
    setWsLoading(true)
    try {
      const res = await fetchWithAdminAuth(BACKEND_API + '/api/whatsapp/logout', { method: 'POST' })
      if (res.ok) {
        await showAlert('تم تسجيل الخروج بنجاح وجاري إعادة تهيئة النظام لطلب رمز جديد...', 'تم تسجيل الخروج')
        fetchWhatsappStatus()
      } else {
        const err = await res.json()
        await showAlert('فشل تسجيل الخروج: ' + (err.error || 'خطأ غير معروف'), 'خطأ')
      }
    } catch (err: any) {
      await showAlert('خطأ في الاتصال بالخادم: ' + err.message, 'خطأ')
    } finally {
      setWsLoading(false)
    }
  }

  const uploadAdminImage = async (file: File, altText: string, title?: string, type?: string) => {
    const uploadData = new FormData()
    uploadData.append('image', file)
    uploadData.append('altText', altText || file.name)
    if (title) uploadData.append('title', title)

    const url = type ? `${BACKEND_API}/api/upload?type=${type}` : `${BACKEND_API}/api/upload`
    const res = await fetchWithAdminAuth(url, { method: 'POST', body: uploadData }, null)
    const result = await res.json()
    if (!res.ok || !result.url) {
      throw new Error(result.error || 'فشل في رفع الصورة')
    }
    return result
  }

  const handleFileUpload = async (
    selection: File | File[],
    type: 'main' | 'second' | 'brand' | 'gallery' | 'side1' | 'side2' | 'prod1' | 'prod2' | 'prod3' | 'prod4',
    gallerySlot?: { index: number; source: string }
  ) => {
    if (!selection) return
    const files = Array.isArray(selection) ? selection : [selection]
    if (!files.length) return
    const isProductPhoto = activeTab === 'products' && (type === 'main' || type === 'second' || type === 'gallery')
    if (isProductPhoto && productUploadActiveRef.current) return
    if (isProductPhoto) productUploadActiveRef.current = true
    const requestId = itemRequestRef.current
    if (type === 'brand') setBrandUploading(true)
    else setUploading(true)

    try {
      const uploadType = isProductPhoto ? 'product' : (type === 'side1' || type === 'side2') ? 'side-banner' : undefined
      for (const file of files) {
        if (requestId !== itemRequestRef.current) return
        try {
          const altText = type === 'brand' ? formData.brandName : formData.imageAlt || formData.title || file.name
          const result = await uploadAdminImage(file, altText, formData.title, uploadType)
          if (requestId !== itemRequestRef.current) return
          if (type === 'brand') setFormData((prev: any) => ({ ...prev, brandImage: result.url }))
          else if (type === 'main') setFormData((prev: any) => ({
            ...prev,
            image: result.url,
            imageAlt: prev.imageAlt || result.altText || prev.title || '',
            imageWidth: result.width || prev.imageWidth || null,
            imageHeight: result.height || prev.imageHeight || null
          }))
          else if (type === 'second' || type === 'gallery') {
            setFormData((prev: any) => {
              const current = parseImageList(prev.images)
              if (gallerySlot && current[gallerySlot.index] !== gallerySlot.source) return prev
              if (type === 'second') current[0] = result.url
              else if (gallerySlot) current[gallerySlot.index] = result.url
              else current.push(result.url)
              return { ...prev, images: serializeImageList(current) }
            })
          }
          else if (type === 'side1') setFormData((prev: any) => ({ ...prev, side1Image: result.url }))
          else if (type === 'side2') setFormData((prev: any) => ({ ...prev, side2Image: result.url }))
          else if (type.startsWith('prod')) setFormData((prev: any) => ({ ...prev, [`${type}Image`]: result.url }))
          addLog('تم رفع الصورة بنجاح')
        } catch (err: any) {
          if (requestId !== itemRequestRef.current) return
          if (err.isAdminUnauthorized) {
            addLog('انتهت جلسة المسؤول أثناء رفع الصورة')
            return
          }
          await showAlert('فشل الرفع: ' + err.message, 'خطأ في الرفع')
          addLog('خطأ في الرفع: ' + err.message)
        }
      }
    } finally {
      if (isProductPhoto) productUploadActiveRef.current = false
      if (type === 'brand') setBrandUploading(false)
      else setUploading(false)
    }
  }

  const syncAdminUrl = (
    tab: string,
    editId: string | null = null,
    isNew: boolean = false,
    replace: boolean = false,
    productsView = productsViewRef.current
  ) => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams()
    if (tab) params.set('tab', tab)
    if (tab === 'products') {
      productsViewInitializedRef.current = true
      params.set('page', String(productsView.page))
      if (productsView.query) params.set('q', productsView.query)
      productsViewRef.current = productsView
      try { sessionStorage.setItem(PRODUCTS_VIEW_KEY, JSON.stringify(productsView)) } catch {}
    }
    if (editId) {
      params.set('edit', editId)
    } else if (isNew) {
      params.set('new', '1')
    }
    const searchStr = params.toString() ? `?${params.toString()}` : ''
    // Local actions already updated the form. Do not reload it when Next observes the URL.
    processedSearchRef.current = params.toString()
    const targetUrl = `${window.location.pathname}${searchStr}`
    const currentUrl = `${window.location.pathname}${window.location.search}`
    if (targetUrl !== currentUrl) {
      const stateObj = { adminTab: tab, editId: editId || null, isNew: !!isNew }
      if (replace) {
        window.history.replaceState(stateObj, '', targetUrl)
      } else {
        window.history.pushState(stateObj, '', targetUrl)
      }
    }
  }

  const setSearchQuery = (query: string) => {
    if (query === searchQuery) return
    setSearchQueryValue(query)
    if (activeTab === 'products') {
      setData([])
      setLoading(true)
      setProductsPage(1)
      syncAdminUrl('products', null, false, true, { page: 1, query })
    }
  }

  const productsPageCount = Math.max(1, Math.ceil(productsTotal / PRODUCTS_PAGE_SIZE))
  const handleProductsPageChange = (page: number) => {
    if (loading) return
    const nextPage = Math.max(1, Math.min(page, productsPageCount))
    if (nextPage === productsPage) return
    setData([])
    setLoading(true)
    setProductsPage(nextPage)
    syncAdminUrl('products', null, false, false, { page: nextPage, query: searchQuery })
  }

  const visibleData = activeTab === 'products' ? data : data.filter(item =>
    String(item.title || item.name || item.orderNumber || item.customerName || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const populateForm = (item: any = null, targetTab: string = activeTab) => {
    if (item) {
      const normalizedItem = normalizeProductTranslations(item)
      setEditingItem(item)
      setFormData({
        ...normalizedItem,
        brandName: normalizedItem.brand?.name || '',
        brandImage: normalizedItem.brand?.image || ''
      })
      setBrandSearch(item.brand?.name || '')
      try {
        const sf = item.supplementFacts ? (typeof item.supplementFacts === 'string' ? JSON.parse(item.supplementFacts) : item.supplementFacts) : []
        if (Array.isArray(sf)) {
          setSupplementFactsList(sf)
        } else if (sf && Array.isArray(sf.rows)) {
          setSupplementFactsList(sf.rows)
        } else if (sf && typeof sf === 'object') {
          const text = sf.ar || sf.en || ''
          const lines = String(text).split('\n').map((l: string) => l.trim()).filter(Boolean)
          const list = lines.map((line: string) => {
            const parts = line.split(':')
            return {
              name: parts[0]?.trim() || line,
              amount: parts[1]?.trim() || '',
              dv: parts[2]?.trim() || ''
            }
          })
          setSupplementFactsList(list)
        } else {
          setSupplementFactsList([])
        }
      } catch {
        setSupplementFactsList([])
      }
      try {
        const rawSizes = item.sizeOptions || item.sizesPrices
        const sp = rawSizes ? (typeof rawSizes === 'string' ? JSON.parse(rawSizes) : rawSizes) : []
        setSizesPricesList(Array.isArray(sp) ? sp : [])
      } catch {
        setSizesPricesList([])
      }
      try {
        setProductSpecsObj(readProductSpecifications(item.specifications))
      } catch {
        setProductSpecsObj({})
      }
      try {
        const info = item.keyInfo ? (typeof item.keyInfo === 'string' ? JSON.parse(item.keyInfo) : item.keyInfo) : {}
        setKeyInfoObj(item.expiryDate ? { ...info, bestBefore: item.expiryDate, bestBefore_en: item.expiryDate } : info)
      } catch {
        setKeyInfoObj(item.expiryDate ? { bestBefore: item.expiryDate, bestBefore_en: item.expiryDate } : {})
      }
      try {
        const flags = item.certifications ? (typeof item.certifications === 'string' ? JSON.parse(item.certifications) : item.certifications) : {}
        const { nonGMO, ...currentFlags } = flags || {}
        setCertificationsObj({ ...currentFlags, ...(currentFlags.nonGmo === undefined && nonGMO === true ? { nonGmo: true } : {}) })
      } catch {
        setCertificationsObj({})
      }
      try {
        setDosageCalculatorObj(item.dosageCalculator ? (typeof item.dosageCalculator === 'string' ? JSON.parse(item.dosageCalculator) : item.dosageCalculator) : DEFAULT_DOSAGE_CALCULATOR)
      } catch {
        setDosageCalculatorObj(DEFAULT_DOSAGE_CALCULATOR)
      }
      try {
        const faqs = item.faqs ? (typeof item.faqs === 'string' ? JSON.parse(item.faqs) : item.faqs) : []
        setFaqsList(Array.isArray(faqs) ? faqs : [])
      } catch {
        setFaqsList([])
      }
    } else {
      setEditingItem(null)
      setBrandSearch('')
      setSupplementFactsList([])
      setSizesPricesList([])
      setProductSpecsObj({})
      setKeyInfoObj({})
      setCertificationsObj({})
      setDosageCalculatorObj(DEFAULT_DOSAGE_CALCULATOR)
      setFaqsList([])
      if (targetTab === 'products') {
        setFormData({
          title: '', desc: '', features: '', price: '', oldPrice: '',
          image: '', images: '', sizes: '', brandName: '', brandImage: '',
          discountType: '', discountValue: '',
          categoryId: '',
          sizesPrices: '', productSpecs: '', keyInfo: '', certifications: '',
          overview: '', warnings: '', disclaimer: '', directions: '', ingredients: '', supplementFacts: '', dosageCalculator: '',
          titleEn: '', descEn: '', featuresEn: '', usageEn: '', ingredientsEn: '', warningsEn: '', disclaimerEn: '', seoKeywordsEn: '', seoDescEn: ''
        })
      } else if (targetTab === 'offers') {
        setFormData({ title: '', discount: '', image: '', productId: '' })
      } else if (targetTab === 'medical-tips') {
        setFormData({ title: '', titleEn: '', content: '', contentEn: '', image: '' })
      } else {
        setFormData({ name: '', nameEn: '', title: '', image: '' })
      }
    }
  }

  const openItemById = async (targetTab: string, id: string, skipHistory: boolean = false) => {
    const requestId = ++itemRequestRef.current
    const isCurrentRequest = () => itemRequestRef.current === requestId
    const foundInMemory = (targetTab === activeTab ? data.find(i => String(i.id) === String(id)) : null)
      || (targetTab === 'products' ? productsList.find(i => String(i.id) === String(id)) : null)
    if (foundInMemory) {
      setLoading(false)
      populateForm(foundInMemory, targetTab)
      setIsModalOpen(true)
      if (!skipHistory) {
        syncAdminUrl(targetTab, id, false, false)
      }
      return
    }

    setLoading(true)
    try {
      if (targetTab === 'products') {
        const res = await fetch(`${BACKEND_API}/api/products/${id}?t=${Date.now()}`)
        if (res.ok) {
          const item = await res.json()
          if (!isCurrentRequest()) return
          populateForm(item, targetTab)
          setIsModalOpen(true)
          if (!skipHistory) {
            syncAdminUrl(targetTab, id, false, false)
          }
          return
        }
      } else {
        const endpoint = ADMIN_TABS.find(t => t.id === targetTab)?.endpoint
        if (endpoint) {
          const res = await fetchWithAdminAuth(`${BACKEND_API}/api/${endpoint}?t=${Date.now()}`)
          if (res.ok) {
            const list = await res.json()
            if (!isCurrentRequest()) return
            if (Array.isArray(list)) {
              const match = list.find(i => String(i.id) === String(id))
              if (match) {
                populateForm(match, targetTab)
                setIsModalOpen(true)
                if (!skipHistory) {
                  syncAdminUrl(targetTab, id, false, false)
                }
                return
              }
            }
          }
        }
      }
      if (!isCurrentRequest()) return
      addLog(`تعذر العثور على العنصر رقم ${id}`)
      syncAdminUrl(targetTab, null, false, true)
    } catch (err: any) {
      if (!isCurrentRequest()) return
      addLog(`خطأ في جلب تفاصيل العنصر: ${err.message}`)
      syncAdminUrl(targetTab, null, false, true)
    } finally {
      if (isCurrentRequest()) setLoading(false)
    }
  }

  const handleOpenModal = (item: any = null, skipHistory: boolean = false) => {
    itemRequestRef.current++
    setLoading(false)
    hasOpenedModalInSessionRef.current = !skipHistory
    populateForm(item, activeTab)
    setIsModalOpen(true)
    if (!skipHistory && typeof window !== 'undefined') {
      syncAdminUrl(activeTab, item?.id || null, !item, false)
    }
  }

  const handleCloseModal = (skipHistory: boolean | any = false) => {
    itemRequestRef.current++
    setLoading(false)
    const skip = typeof skipHistory === 'boolean' ? skipHistory : false
    setIsModalOpen(false)
    setEditingItem(null)
    if (!skip && typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search)
      if (searchParams.has('edit') || searchParams.has('new')) {
        if (hasOpenedModalInSessionRef.current) {
          hasOpenedModalInSessionRef.current = false
          window.history.back()
        } else {
          syncAdminUrl(activeTab, null, false, false)
        }
      }
    }
  }

  const handleTabChange = (tabId: string) => {
    itemRequestRef.current++
    hasOpenedModalInSessionRef.current = false
    setActiveTab(tabId)
    if (tabId !== activeTab) setData([])
    if (tabId === 'products') {
      if (!productsViewInitializedRef.current) {
        try {
          const saved = JSON.parse(sessionStorage.getItem(PRODUCTS_VIEW_KEY) || 'null')
          if (saved) productsViewRef.current = { page: parseProductsPage(String(saved.page)), query: typeof saved.query === 'string' ? saved.query : '' }
        } catch {}
      }
      setProductsPage(productsViewRef.current.page)
    }
    setSearchQueryValue(tabId === 'products' ? productsViewRef.current.query : '')
    setIsModalOpen(false)
    setEditingItem(null)
    syncAdminUrl(tabId, null, false, false)
  }

  const handleOpenOrderDetails = (order: any) => {
    if (typeof window !== 'undefined' && !selectedOrderForDetails) {
      window.history.pushState({ adminOrderModal: true }, '', window.location.href)
    }
    setSelectedOrderForDetails(order)
  }

  const handleCloseOrderDetails = () => {
    setSelectedOrderForDetails(null)
    if (typeof window !== 'undefined' && window.history.state?.adminOrderModal) {
      window.history.back()
    }
  }

  const handleOpenOrderWaybill = (order: any) => {
    if (typeof window !== 'undefined' && !selectedOrderForWaybill) {
      window.history.pushState({ adminWaybillModal: true }, '', window.location.href)
    }
    setSelectedOrderForWaybill(order)
  }

  const handleCloseOrderWaybill = () => {
    setSelectedOrderForWaybill(null)
    if (typeof window !== 'undefined' && window.history.state?.adminWaybillModal) {
      window.history.back()
    }
  }

  const handleAIFill = async () => {
    if (!formData.title && !formData.titleEn) {
      await showAlert('يرجى إدخال اسم المنتج بالعربية أو الإنجليزية أولاً!', 'حقل مطلوب')
      return
    }
    setIsAILoading(true)
    const requestId = itemRequestRef.current
    const searchLabel = (formData.title || formData.titleEn || '').substring(0, 25)
    addLog(`جاري البحث عن "${searchLabel}" في Google وقواعد المكملات الرسمية (NIH / OpenFoodFacts / Wikipedia)...`)
    try {
      const response = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/products/open-autofill`, {
        method: 'POST',
        body: JSON.stringify({
          productId: editingItem?.id || '',
          title: formData.title || '',
          titleEn: formData.titleEn || '',
          brandId: formData.brandId || '',
          brandName: formData.brandName || brandSearch || '',
          categoryId: formData.categoryId || '',
          barcode: productSpecsObj.upc || productSpecsObj.barcode || '',
          price: formData.price,
        }),
      })

      const data = await response.json()
      if (requestId !== itemRequestRef.current) return
      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`)
      }

      const f = data.fields || {}
      const categoryNames: string[] = data.verification?.catalogCategoryNames || []
      const suggestedCategory = categoryNames.map((name) => categories.find((category: any) =>
        [category.name, category.nameEn].some((value) => value?.trim().toLowerCase() === name.toLowerCase())
      )).find(Boolean)
      const shouldSuggestCategory = !formData.categoryId || data.verification?.categoryConflict
      setFormData((prev: any) => ({
        ...prev,
        title: f.title || prev.title,
        titleEn: f.titleEn || prev.titleEn,
        categoryId: shouldSuggestCategory && prev.categoryId === formData.categoryId && suggestedCategory ? suggestedCategory.id : prev.categoryId,
        desc: f.desc || prev.desc,
        descEn: f.descEn || prev.descEn,
        features: f.features || prev.features,
        featuresEn: f.featuresEn || prev.featuresEn,
        seoTitle: f.seoTitle || prev.seoTitle,
        seoTitleEn: f.seoTitleEn || prev.seoTitleEn,
        seoKeywords: f.seoKeywords || prev.seoKeywords,
        seoKeywordsEn: f.seoKeywordsEn || prev.seoKeywordsEn,
        seoDesc: f.seoDesc || prev.seoDesc,
        seoDescEn: f.seoDescEn || prev.seoDescEn,
        warnings: f.warnings || prev.warnings,
        warningsEn: f.warningsEn || prev.warningsEn,
        directions: f.directions || prev.directions,
        usageEn: f.usageEn || prev.usageEn,
        ingredients: f.ingredients || prev.ingredients,
        ingredientsEn: f.ingredientsEn || prev.ingredientsEn,
        disclaimer: f.disclaimer || prev.disclaimer,
        disclaimerEn: f.disclaimerEn || prev.disclaimerEn,
        imageAlt: f.imageAlt || prev.imageAlt,
      }))

      if (Array.isArray(f.supplementFacts) && f.supplementFacts.length > 0) {
        setSupplementFactsList(f.supplementFacts)
      }
      if (Array.isArray(f.sizeOptions) && f.sizeOptions.length > 0) {
        setSizesPricesList(previous => mergeAutofillSizes(previous, f.sizeOptions))
      }
      if (f.productSpecs && typeof f.productSpecs === 'object') {
        setProductSpecsObj((prev: any) => {
          const specs = { ...(prev || {}), ...f.productSpecs }
          for (const key of ['sku', 'shippingWeight', 'dimensions']) {
            if (prev?.[key]) {
              specs[key] = prev[key]
              specs[key + '_en'] = prev[key + '_en']
            }
          }
          return specs
        })
      }
      if (f.keyInfo && typeof f.keyInfo === 'object') {
        setKeyInfoObj((prev: any) => ({
          ...(prev || {}), ...f.keyInfo,
          ...(prev?.bestBefore ? { bestBefore: prev.bestBefore, bestBefore_en: prev.bestBefore_en || prev.bestBefore } : {}),
        }))
      }
      if (f.certifications && typeof f.certifications === 'object') {
        setCertificationsObj((prev: any) => ({ ...(prev || {}), ...f.certifications }))
      }
      if (f.dosageCalculator && typeof f.dosageCalculator === 'object') {
        setDosageCalculatorObj(f.dosageCalculator)
      }
      if (Array.isArray(f.faqs) && f.faqs.length > 0) {
        setFaqsList(f.faqs)
      }

      const sourcesStr = data.sourcesUsed?.length ? data.sourcesUsed.join(' + ') : 'بيانات النموذج'
      const matchedInfo = data.matchedLabel ? ` (مطابقة عبوة: ${data.matchedLabel.brand} - ${data.matchedLabel.fullName})` : ''
      const noticeInfo = data.verification?.notice ? ` | تنبيه: ${data.verification.notice}` : ''
      if (shouldSuggestCategory && suggestedCategory) addLog(`التصنيف المقترح في الكتالوج: ${suggestedCategory.name}`)
      addLog(`تم إكمال البيانات من المصادر المفتوحة${matchedInfo}: ${sourcesStr}${noticeInfo}`)
      const needsStockData = [
        !keyInfoObj.bestBefore && !f.keyInfo?.bestBefore ? 'تاريخ صلاحية الدفعة' : '',
        (formData.price == null || String(formData.price).trim() === '') &&
          !sizesPricesList.some(option => option.price != null && String(option.price).trim() !== '') ? 'سعر المتجر' : '',
      ].filter(Boolean)
      if (needsStockData.length) addLog(`حقول تحتاج بيانات مخزون المتجر: ${needsStockData.join('، ')}`)
    } catch (err: any) {
      if (requestId !== itemRequestRef.current) return
      console.error(err)
      addLog(`تعذر الإكمال من المصادر المفتوحة: ${err.message || 'يرجى المحاولة مرة أخرى'}`)
      await showAlert(`تعذر إكمال تفاصيل المنتج: ${err.message || 'يرجى المحاولة مرة أخرى'}`, 'تعذر جلب البيانات')
    } finally {
      setIsAILoading(false)
    }
  }

  const handleSEOAI = async () => {
    if (!formData.title && !formData.titleEn) {
      await showAlert('يرجى إدخال اسم المنتج بالعربية أو الإنجليزية أولاً!', 'حقل مطلوب')
      return
    }
    setIsSEOLoading(true)
    const requestId = itemRequestRef.current
    try {
      addLog('جاري استخراج الكلمات المفتاحية والـ Meta من بحث Google والمصادر المفتوحة...')
      const response = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/products/open-autofill`, {
        method: 'POST',
        body: JSON.stringify({
          productId: editingItem?.id || '',
          title: formData.title || '',
          titleEn: formData.titleEn || '',
          brandId: formData.brandId || '',
          brandName: formData.brandName || brandSearch || '',
          categoryId: formData.categoryId || '',
          barcode: productSpecsObj.upc || productSpecsObj.barcode || '',
          price: formData.price,
        }),
      })

      const data = await response.json()
      if (requestId !== itemRequestRef.current) return
      if (!response.ok) {
        throw new Error(data.error || `SEO generation failed (${response.status})`)
      }

      const f = data.fields || {}
      setFormData((prev: any) => ({
        ...prev,
        title: prev.title || f.title,
        titleEn: prev.titleEn || f.titleEn,
        seoTitle: f.seoTitle || prev.seoTitle,
        seoTitleEn: f.seoTitleEn || prev.seoTitleEn,
        seoDesc: f.seoDesc || prev.seoDesc,
        seoDescEn: f.seoDescEn || prev.seoDescEn,
        seoKeywords: f.seoKeywords || prev.seoKeywords,
        seoKeywordsEn: f.seoKeywordsEn || prev.seoKeywordsEn,
      }))

      if (Array.isArray(f.faqs) && f.faqs.length > 0 && (!Array.isArray(faqsList) || faqsList.length === 0)) {
        setFaqsList(f.faqs)
      }

      addLog(`تم توليد بيانات SEO (${data.sourcesUsed?.length ? data.sourcesUsed.join(' + ') : 'بيانات النموذج'})`)
    } catch (err: any) {
      if (requestId !== itemRequestRef.current) return
      console.error(err)
      addLog(`فشل جلب بيانات SEO: ${err.message}`)
      await showAlert(`فشل جلب بيانات SEO: ${err.message}`, 'خطأ في توليد الـ SEO')
    } finally {
      setIsSEOLoading(false)
    }
  }

  const handleProductRowSEO = async (productId: string) => {
    setRowSeoLoading(productId)
    addLog('جاري تحديث SEO للمنتج عبر بحث Google والمصادر المفتوحة...')
    try {
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/products/${productId}/generate-seo`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      })
      const resData = await res.json()
      if (res.ok) {
        await showAlert('تم تحديث بيانات SEO للمنتج عبر Google والمصادر المفتوحة بنجاح!', 'تحديث ناجح')
        addLog('تم تحديث الـ SEO للمنتج عبر Google والمصادر المفتوحة بنجاح.')
        await fetchData()
      } else {
        await showAlert(resData.error || 'فشل تحديث الـ SEO', 'خطأ')
      }
    } catch (err: any) {
      await showAlert('حدث خطأ أثناء الاتصال بالخادم: ' + err.message, 'خطأ')
    } finally {
      setRowSeoLoading(null)
    }
  }

  const translateText = async (text: string) => {
    const cleaned = text?.trim()
    if (!cleaned) return ''

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const res = await fetchWithAdminAuth(BACKEND_API + '/api/translate', {
        method: 'POST',
        body: JSON.stringify({ text: cleaned })
      })

      const data = await res.json().catch(() => ({}))
      if (res.ok) return (data.translation || '').trim()

      if (attempt === 3 || ![429, 500, 502, 503, 504].includes(res.status)) {
        throw new Error(data.error || 'Translation failed')
      }

      await new Promise(resolve => setTimeout(resolve, 500 * attempt))
    }

    return ''
  }

  const translateObjectField = async (source: any, target: any, key: string, targetKey = `${key}_en`) => {
    if (!source?.[key] || source?.[targetKey]) return target
    return { ...target, [targetKey]: await translateText(source[key]) }
  }

  const translateSupplementFacts = async () => {
    const list = Array.isArray(supplementFactsList) ? supplementFactsList : []
    return Promise.all(list.map(async (item: any) => {
      let translated = { ...item }
      translated = await translateObjectField(item, translated, 'name')
      translated = await translateObjectField(item, translated, 'amount')
      return translated
    }))
  }

  const translateKeyInfo = async () => {
    let translated = { ...keyInfoObj }
    for (const key of ['servingSize', 'dailyServingSize', 'totalServings', 'origin', 'bestBefore']) {
      translated = await translateObjectField(keyInfoObj, translated, key)
    }
    return translated
  }

  const translateProductSpecs = async () => {
    let translated = { ...productSpecsObj }
    for (const key of ['shippingWeight', 'dimensions']) {
      translated = await translateObjectField(productSpecsObj, translated, key)
    }
    return translated
  }

  const translateDosageCalculator = async () => {
    const source = dosageCalculatorObj || {}
    let translated = { ...source }
    translated = await translateObjectField(source, translated, 'title')
    translated = await translateObjectField(source, translated, 'optionsLabel')

    translated.rules = await Promise.all((source.rules || []).map(async (rule: any) => {
      let translatedRule = { ...rule }
      for (const key of ['label', 'maleDose', 'maleCapsules', 'maleTip', 'femaleDose', 'femaleCapsules', 'femaleTip']) {
        translatedRule = await translateObjectField(rule, translatedRule, key)
      }
      return translatedRule
    }))

    return translated
  }

  const handleAutoTranslate = async () => {
    if (!formData.title && !formData.desc) {
      await showAlert('يرجى إدخال بيانات المنتج العربية أولاً ثم الضغط على الترجمة.', 'حقل مطلوب')
      return
    }

    setIsTranslatingLoading(true)
    addLog('جاري ترجمة بيانات المنتج إلى الإنجليزية...')

    try {
      const [
        titleEn,
        descEn,
        featuresEn,
        usageEn,
        ingredientsEn,
        warningsEn,
        disclaimerEn,
        seoKeywordsEn,
        seoDescEn,
        translatedSupplementFacts,
        translatedKeyInfo,
        translatedProductSpecs,
        translatedDosageCalculator
      ] = await Promise.all([
        translateText(formData.title || ''),
        translateText(formData.desc || ''),
        translateText(formData.features || ''),
        translateText(formData.directions || ''),
        translateText(formData.ingredients || ''),
        translateText(formData.warnings || ''),
        translateText(formData.disclaimer || ''),
        translateText(formData.seoKeywords || ''),
        translateText(formData.seoDesc || ''),
        translateSupplementFacts(),
        translateKeyInfo(),
        translateProductSpecs(),
        translateDosageCalculator()
      ])

      setFormData((prev: any) => ({
        ...prev,
        titleEn: titleEn || prev.titleEn || '',
        descEn: descEn || prev.descEn || '',
        featuresEn: featuresEn || prev.featuresEn || '',
        usageEn: usageEn || prev.usageEn || '',
        ingredientsEn: ingredientsEn || prev.ingredientsEn || '',
        warningsEn: warningsEn || prev.warningsEn || '',
        disclaimerEn: disclaimerEn || prev.disclaimerEn || '',
        seoKeywordsEn: seoKeywordsEn || prev.seoKeywordsEn || '',
        seoDescEn: seoDescEn || prev.seoDescEn || ''
      }))

      setSupplementFactsList(translatedSupplementFacts)
      setKeyInfoObj(translatedKeyInfo)
      setProductSpecsObj(translatedProductSpecs)
      setDosageCalculatorObj(translatedDosageCalculator)

      addLog('تمت إضافة الترجمة الإنجليزية لكل بيانات المنتج بنجاح!')
    } catch (err: any) {
      console.error(err)
      addLog('فشل ترجمة بيانات المنتج.')
      await showAlert(err.message || 'فشل ترجمة بيانات المنتج', 'خطأ في الترجمة')
    } finally {
      setIsTranslatingLoading(false)
    }
  }

  const handleTipAI = async () => {
    if (!formData.title) {
      await showAlert('يرجى إدخال عنوان أو موضوع النصيحة أولاً في حقل "عنوان النصيحة"!', 'حقل مطلوب')
      return
    }
    setIsAILoading(true)
    addLog(`جاري توليد المقالة الطبية عن: ${formData.title.substring(0, 15)}...`)
    try {
      const response = await fetchWithAdminAuth(`${BACKEND_API}/api/ai/generate`, {
        method: 'POST',
        body: JSON.stringify({
          provider: aiProvider,
          max_tokens: AI_MAX_TOKENS.tip,
          model: 'meta-llama/llama-3.3-70b-instruct:free',
          response_format: { type: 'json_object' },
          models: [
            'meta-llama/llama-3.3-70b-instruct:free',
            'qwen/qwen-2.5-72b-instruct:free',
            'google/gemini-2.0-flash-exp:free'
          ],
          messages: [
            {
              role: 'system',
              content: `أنت طبيب وخبير صحي محترف جداً. طلب منك كتابة مقالة صحية.
سيتم إعطاؤك موضوع أو عنوان المقالة. 
قم بإرجاع النتيجة بصيغة JSON فقط كالتالي:
{
  "title": "عنوان المقالة الاحترافي (جذاب وعلمي)",
  "content": "محتوى المقالة الطبية. اكتب مقالة متكاملة، احترافية، ومقسمة لفقرات. ابدأ بمقدمة، ثم النقاط الرئيسية، ثم خاتمة. يجب أن يكون النص منسقاً للقراءة (استخدم \\n للأسطر الجديدة)."
}
بدون أي نصوص إضافية خارج الـ JSON.`
            },
            { role: 'user', content: formData.title }
          ]
        })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error?.message || data.error || `AI request failed (${response.status})`)
      }

      if (data.choices && data.choices[0]) {
        const parsed = parseAIJSON(data.choices[0].message.content)
        setFormData((prev: any) => ({
          ...prev,
          title: parsed.title || prev.title,
          content: parsed.content || prev.content
        }))
        addLog('تم كتابة المقالة بنجاح!')
      } else {
        throw new Error(data.error?.message || 'Invalid Response from AI')
      }
    } catch (err) {
      console.error(err)
      addLog('فشل توليد المقالة.')
    } finally {
      setIsAILoading(false)
    }
  }

  const handleDownloadBackup = async (type: 'data' | 'full' = 'full') => {
    setBackupLoading(true)
    setBackupTypeLoading(type)
    addLog(type === 'data' ? 'جاري تجهيز نسخة البيانات السريعة...' : 'جاري تجهيز النسخة الاحتياطية الشاملة...')
    let objectUrl: string | null = null
    try {
      const jobRes = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/backup/jobs`, {
        method: 'POST',
        body: JSON.stringify({ type }),
      })

      if (jobRes.ok) {
        let currentJob = await jobRes.json()
        setBackupJob(currentJob)
        while (currentJob && currentJob.status === 'building') {
          await new Promise(resolve => setTimeout(resolve, 1200))
          const pollRes = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/backup/jobs/${encodeURIComponent(currentJob.id)}`, {
            cache: 'no-store',
          })
          if (!pollRes.ok) {
            const errBody = await pollRes.json().catch(() => null)
            throw new Error(errBody?.error || `تعذر متابعة تجهيز النسخة (${pollRes.status})`)
          }
          currentJob = await pollRes.json()
          setBackupJob(currentJob)
        }
        if (currentJob?.status === 'failed') {
          throw new Error(currentJob.error || 'فشل تجهيز النسخة الاحتياطية على السيرفر')
        }
        if (currentJob?.status === 'ready' && currentJob.downloadUrl) {
          const a = document.createElement('a')
          a.href = currentJob.downloadUrl
          a.download = currentJob.filename || `the-vitahub-${type}-backup-${new Date().toISOString().slice(0, 10)}.zip`
          a.style.display = 'none'
          document.body.appendChild(a)
          a.click()
          a.remove()
          addLog('النسخة جاهزة وبدأ التحميل المباشر الداعم للاستكمال')
          return
        }
      } else if (jobRes.status !== 404) {
        const errorBody = await jobRes.json().catch(() => null)
        throw new Error(errorBody?.error || `فشل بدء تجهيز النسخة (${jobRes.status})`)
      }

      const ticketRes = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/backup/ticket`, {
        method: 'POST',
        body: JSON.stringify({ type }),
      })

      if (ticketRes.ok) {
        const { ticket } = await ticketRes.json()
        if (ticket) {
          const downloadUrl = `${BACKEND_API}/api/admin/backup?type=${type}&ticket=${encodeURIComponent(ticket)}`
          const a = document.createElement('a')
          a.href = downloadUrl
          a.download = `the-vitahub-${type}-backup-${new Date().toISOString().slice(0, 10)}.zip`
          a.style.display = 'none'
          document.body.appendChild(a)
          a.click()
          a.remove()
          addLog('بدأ تحميل النسخة الاحتياطية مباشرة من المتصفح')
          return
        }
      } else if (ticketRes.status !== 404) {
        const errorBody = await ticketRes.json().catch(() => null)
        throw new Error(errorBody?.error || `فشل تجهيز رابط التحميل (${ticketRes.status})`)
      }

      const response = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/backup?type=${type}`, {}, null)
      const blob = await readBackupFile(response)
      objectUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = objectUrl
      a.download = `the-vitahub-${type}-backup-${new Date().toISOString().slice(0, 10)}.zip`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      a.remove()
      addLog('تم تجهيز ملف النسخة الاحتياطية وبدء حفظه بنجاح')
    } catch (err: any) {
      await showAlert('حدث خطأ أثناء تحميل النسخة الاحتياطية: ' + err.message, 'خطأ')
      addLog('خطأ في تحميل النسخة الاحتياطية')
    } finally {
      if (objectUrl) {
        const downloadUrl = objectUrl
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000)
      }
      setBackupLoading(false)
      setBackupTypeLoading(null)
    }
  }

  const handleRestoreBackup = async (file: File) => {
    if (!file) return
    if (!(await showConfirm('تحذير: استعادة النسخة الاحتياطية سيؤدي إلى مسح كافة البيانات الحالية بالمتجر (المنتجات، الطلبات، الأقسام، إلخ) واستبدالها ببيانات الملف. هل أنت متأكد تماماً؟', 'تأكيد الاستعادة والمسح'))) {
      return
    }

    setRestoreLoading(true)
    addLog('جاري استعادة النسخة الاحتياطية للبيانات...')
    try {
      const formData = new FormData()
      formData.append('backup', file)

      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/restore`, {
        method: 'POST',
        body: formData
      }, null)

      if (res.ok) {
        await showAlert('تم استعادة النسخة الاحتياطية بنجاح! تم استبدال كافة البيانات وتحديث الصور.', 'استعادة ناجحة')
        addLog('تمت استعادة البيانات بنجاح')
        fetchStats()
        fetchMeta()
      } else {
        const err = await res.json()
        await showAlert('فشل استعادة النسخة الاحتياطية: ' + (err.error || 'خطأ غير معروف'), 'خطأ')
        addLog('خطأ في استعادة البيانات')
      }
    } catch (err: any) {
      await showAlert('خطأ في الاتصال بالخادم: ' + err.message, 'خطأ')
      addLog('خطأ في الاستعادة')
    } finally {
      setRestoreLoading(false)
    }
  }

  const handleExcelImport = async (e?: React.ChangeEvent<HTMLInputElement>) => {
    const file = e?.target.files?.[0]
    const pendingJobId = sessionStorage.getItem('mithaly_excel_import_job')
    if ((!file && !pendingJobId) || excelImportActiveRef.current) return
    const fileError = file && !pendingJobId ? getExcelImportFileError(file) : null
    if (fileError) {
      await showAlert(fileError, 'ملف غير صالح')
      if (e) e.target.value = ''
      return
    }

    excelImportActiveRef.current = true
    setExcelImporting(true)
    addLog(pendingJobId ? 'جاري متابعة عملية الاستيراد السابقة...' : `يجري استيراد المنتجات من ملف Excel: ${file!.name}...`)

    const requestImport = (path: string, init?: RequestInit) => fetchWithAdminAuth(`${BACKEND_API}/api/products/import-excel${path}`, init, null)
    const onProgress = (progress: { totalRows: number; processedCount: number; importedCount: number; updatedCount: number }) => {
      addLog(`تقدّم الاستيراد: ${progress.processedCount}/${progress.totalRows} منتج، إضافة ${progress.importedCount} وتحديث ${progress.updatedCount}.`)
    }
    const clearPendingImport = () => {
      sessionStorage.removeItem('mithaly_excel_import_job')
      setExcelImportJobId(null)
    }

    try {
      const result = pendingJobId
        ? await waitForExcelImportJob(pendingJobId, requestImport, onProgress, true)
        : await importExcelFile(file!, crypto.randomUUID(), requestImport, onProgress, jobId => {
          sessionStorage.setItem('mithaly_excel_import_job', jobId)
          setExcelImportJobId(jobId)
        })
      clearPendingImport()
      addLog(result.message || 'تم استيراد المنتجات بنجاح!')
      await showAlert(result.message || 'تم استيراد المنتجات بنجاح!', 'استيراد ناجح')
      fetchData()
    } catch (err: any) {
      if (err.isExcelImportFinished) clearPendingImport()
      console.error('Excel Import Error:', err)
      addLog(`فشل الاستيراد: ${err.message}`)
      await showAlert(
        err.message || 'تعذر معالجة واستيراد ملف Excel',
        'خطأ في الاستيراد'
      )
      fetchData()
    } finally {
      excelImportActiveRef.current = false
      setExcelImporting(false)
      if (excelInputRef.current) {
        excelInputRef.current.value = ''
      }
    }
  }

  const handleClearExcelImport = async () => {
    if (excelImportActiveRef.current) return
    if (!(await showConfirm('إنهاء المتابعة لا يلغي العملية على الخادم. راجع المنتجات المحفوظة قبل رفع ملف جديد لتجنب تكرار التحديثات.', 'إنهاء متابعة الاستيراد'))) return
    sessionStorage.removeItem('mithaly_excel_import_job')
    setExcelImportJobId(null)
  }

  const handleCleanBase64Images = async () => {
    if (!(await showConfirm('تحذير: سيتم البحث في كامل قاعدة البيانات وحذف كافة الصور بصيغة Base64 واستبدالها بصور افتراضية. هل تريد الاستمرار؟', 'تأكيد تنظيف قاعدة البيانات'))) {
      return
    }

    setCleanLoading(true)
    addLog('جاري تنظيف قاعدة البيانات من صور Base64...')
    try {
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/clean-base64-images`, {
        method: 'POST'
      }, null)

      if (res.ok) {
        const data = await res.json()
        await showAlert(`تم تنظيف قاعدة البيانات بنجاح! تم تحديث عدد ${data.count || 0} سجل.`, 'تنظيف ناجح')
        addLog(`تم تنظيف قاعدة البيانات بنجاح (تم تحديث ${data.count || 0} سجل)`)
        fetchStats()
        fetchData()
      } else {
        const err = await res.json().catch(() => ({}))
        await showAlert('فشل تنظيف قاعدة البيانات: ' + (err.error || 'خطأ غير معروف'), 'خطأ')
        addLog('خطأ في تنظيف قاعدة البيانات')
      }
    } catch (err: any) {
      await showAlert('خطأ في الاتصال بالخادم: ' + err.message, 'خطأ')
      addLog('خطأ في التنظيف')
    } finally {
      setCleanLoading(false)
    }
  }

  const handleSaveAdminSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetchWithAdminAuth(BACKEND_API + '/api/admin/update-profile', {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail,
          name: adminName,
          password: adminPassword || undefined
        })
      })
      if (res.ok) {
        await showAlert('تم تحديث بيانات المسؤول بنجاح! يرجى استخدام البيانات الجديدة لتسجيل الدخول مستقبلاً.', 'تحديث ناجح')
        setAdminPassword('')
      } else {
        const err = await res.json().catch(() => ({}))
        await showAlert('فشل حفظ البيانات: ' + (err.error || 'خطأ غير معروف'), 'خطأ')
      }
    } catch (err: any) {
      await showAlert('خطأ في الاتصال بالخادم: ' + err.message, 'خطأ')
    } finally {
      setLoading(false)
    }
  }

  const emailSettingsPayload = () => ({
    resend_api_key: resendApiKey && resendApiKey.trim().startsWith('***') ? undefined : resendApiKey.trim(),
    from_email: fromEmail || 'orders@the-vitahub.com',
    from_name: fromName || 'The VitaHub',
    admin_notification_email: adminNotificationEmail || 'the.vitaminshub@gmail.com',
  })

  const handleSaveGeneralSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSettingsSaveLoading(true)
    try {
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/settings`, {
        method: 'POST',
        body: JSON.stringify({
          ...emailSettingsPayload(),
          whatsapp_number: whatsappNumber,
          receiving_number: receivingNumber,
          shipping_rates: shippingRates,
          return_policy: returnPolicy
        })
      })
      if (res.ok) {
        await showAlert('تم حفظ إعدادات Resend وأرقام التواصل بنجاح!', 'تحديث ناجح')
      } else {
        const err = await res.json().catch(() => ({}))
        await showAlert('فشل حفظ إعدادات النظام: ' + (err.error || 'خطأ غير معروف'), 'خطأ')
      }
    } catch (err: any) {
      await showAlert('خطأ في الاتصال بالخادم: ' + err.message, 'خطأ')
    } finally {
      setSettingsSaveLoading(false)
    }
  }

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (testEmailActiveRef.current || settingsSaveLoading) return
    if (!testRecipient.trim()) {
      await showAlert('يرجى إدخال البريد الإلكتروني للمستلم لتجربة الإرسال.', 'حقل مطلوب')
      return
    }
    testEmailActiveRef.current = true
    setTestEmailLoading(true)
    try {
      const res = await fetchWithAdminAuth(`${BACKEND_API}/api/admin/settings/test-email`, {
        method: 'POST',
        body: JSON.stringify({
          to: testRecipient.trim(),
          settings: emailSettingsPayload(),
        })
      })
      const json = await res.json().catch(() => ({}))
      if (res.ok) {
        await showAlert('تم إرسال البريد الإلكتروني التجريبي بنجاح! تفقد صندوق بريدك الوارد (والـ Spam).', 'تم الإرسال بنجاح')
      } else {
        await showAlert('فشل إرسال البريد التجريبي: ' + (json.error || `استجاب الخادم بخطأ HTTP ${res.status}.`), 'خطأ')
      }
    } catch (err: any) {
      await showAlert('خطأ في الاتصال بالخادم: ' + err.message, 'خطأ')
    } finally {
      testEmailActiveRef.current = false
      setTestEmailLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (activeTab === 'products' && productUploadActiveRef.current) return
    setLoading(true)

    try {
      if (activeTab === 'hero') {
        const res = await fetchWithAdminAuth(BACKEND_API + '/api/hero', {
          method: 'PATCH',
          body: JSON.stringify(formData)
        })
        if (res.ok) {
          addLog('تم تحديث بيانات الهيرو بنجاح!')
          await showAlert('تم الحفظ بنجاح!', 'حفظ الهيرو')
          fetchData()
        } else {
          await showAlert('فشل حفظ بيانات الهيرو', 'خطأ')
        }
        setLoading(false)
        return
      }

      let finalBrandId = formData.brandId || null
      if (activeTab === 'products' && formData.brandName && formData.brandName.trim() !== '') {
        const existingBrand = brands.find(b => b.name.toLowerCase() === formData.brandName.trim().toLowerCase())
        if (existingBrand) {
          finalBrandId = existingBrand.id
        } else {
          const brandRes = await fetchWithAdminAuth(BACKEND_API + '/api/brands', {
            method: 'POST',
            body: JSON.stringify({ name: formData.brandName.trim(), image: formData.brandImage })
          })
          if (brandRes.ok) {
            const newBrand = await brandRes.json()
            finalBrandId = newBrand.id
          }
        }
      }

      const endpoint = ADMIN_TABS.find(t => t.id === activeTab)?.endpoint
      const method = editingItem ? 'PATCH' : 'POST'
      const url = editingItem ? `/api/${endpoint}/${editingItem.id}` : `/api/${endpoint}`

      const payload: any = { ...formData }
      delete payload.brandName
      delete payload.brandImage
      delete payload.brand
      delete payload.category

      if (activeTab === 'products') {
        payload.brandId = finalBrandId
        payload.supplementFacts = Array.isArray(supplementFactsList) && supplementFactsList.length > 0 ? JSON.stringify(supplementFactsList) : ''
        const sizes = sizesPricesList.filter(option => String(option.size || '').trim())
        payload.sizeOptions = sizes.length ? JSON.stringify(sizes) : ''
        payload.specifications = Object.keys(productSpecsObj).length > 0 ? JSON.stringify(productSpecsObj) : ''
        payload.keyInfo = Object.keys(keyInfoObj).length > 0 ? JSON.stringify(keyInfoObj) : ''
        payload.expiryDate = String(keyInfoObj.bestBefore || '').trim()
        payload.certifications = Object.keys(certificationsObj).length > 0 ? JSON.stringify(certificationsObj) : ''
        payload.dosageCalculator = dosageCalculatorObj ? JSON.stringify(dosageCalculatorObj) : ''
        payload.faqs = Array.isArray(faqsList) && faqsList.length > 0 ? JSON.stringify(faqsList) : ''
        payload.usage = payload.directions || payload.usage || ''
        payload.usageEn = payload.usageEn || formData.usageEn || formData.directionsEn || ''
        payload.imageAlt = payload.imageAlt || payload.title || ''

        if (!payload.image) {
          await showAlert('يجب رفع الصورة الرئيسية للمنتج قبل الحفظ لأنها الصورة المستخدمة في Google وSEO وكروت المنتجات.', 'الصورة الرئيسية مطلوبة')
          setLoading(false)
          return
        }

        if (payload.price) {
          const p = parseFloat(payload.price)
          payload.price = isNaN(p) ? 0 : p
        } else {
          payload.price = 0
        }

        if (payload.oldPrice) {
          const op = parseFloat(payload.oldPrice)
          payload.oldPrice = isNaN(op) ? null : op
        } else {
          payload.oldPrice = null
        }

        if (payload.discountType && payload.discountValue) {
          const dv = parseFloat(payload.discountValue)
          payload.discountValue = isNaN(dv) ? null : dv
        } else {
          payload.discountType = null
          payload.discountValue = null
        }

        delete payload.directions
      }

      const res = await fetchWithAdminAuth(BACKEND_API + url, {
        method,
        body: JSON.stringify(payload)
      })

      if (res.ok) {
        handleCloseModal()
        await fetchData()
        if (activeTab === 'products') addLog('تم حفظ المنتج، والخادم الخلفي يتولى إشعار Google Indexing وتسجيل النتيجة')
        await showAlert('تم الحفظ بنجاح!', 'حفظ ناجح')
      } else {
        const errData = await res.json()
        await showAlert(`فشل الحفظ: ${errData.error || 'خطأ غير معروف'}`, 'خطأ في الحفظ')
      }
    } catch (err: any) {
      await showAlert(`خطأ: ${err.message}`, 'خطأ')
    } finally {
      setLoading(false)
    }
  }

  const filteredBrands = (Array.isArray(brands) ? brands : []).filter(b => b.name.toLowerCase().includes(brandSearch.toLowerCase()))

  useEffect(() => {
    const handlePopState = () => {
      setSelectedOrderForDetails(null)
      setSelectedOrderForWaybill(null)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    let auth = sessionStorage.getItem('mithaly_admin_auth')
    let token = sessionStorage.getItem('mithaly_admin_token')

    if (!token) {
      auth = localStorage.getItem('mithaly_admin_auth')
      token = localStorage.getItem('mithaly_admin_token')
      if (token) {
        sessionStorage.setItem('mithaly_admin_auth', auth || 'true')
        sessionStorage.setItem('mithaly_admin_token', token)
        localStorage.removeItem('mithaly_admin_auth')
        localStorage.removeItem('mithaly_admin_token')
      }
    }

    if (auth === 'true' && token) {
      queueMicrotask(() => {
        setIsLoggedIn(true)
        setAdminToken(token)
      })
    }
  }, [])

  useEffect(() => {
    if (!isLoggedIn) {
      processedSearchRef.current = null
      itemRequestRef.current++
      return
    }
    if (processedSearchRef.current === adminSearch) return
    processedSearchRef.current = adminSearch
    itemRequestRef.current++
    hasOpenedModalInSessionRef.current = false

    const params = new URLSearchParams(adminSearch)
    const tabParam = params.get('tab')
    const editId = params.get('edit')
    const isNew = params.get('new') === '1'

    const effectiveTab = tabParam && ADMIN_TABS.some(t => t.id === tabParam) ? tabParam : 'products'
    let productsView = productsViewRef.current
    if (effectiveTab === 'products') {
      productsView = { page: parseProductsPage(params.get('page')), query: params.get('q') || '' }
      if (!productsViewInitializedRef.current && !params.has('page') && !params.has('q')) {
        try {
          const saved = JSON.parse(sessionStorage.getItem(PRODUCTS_VIEW_KEY) || 'null')
          if (saved) productsView = { page: parseProductsPage(String(saved.page)), query: typeof saved.query === 'string' ? saved.query : '' }
        } catch {}
      }
      productsViewInitializedRef.current = true
    }
    queueMicrotask(() => {
      if (processedSearchRef.current !== adminSearch) return
      if (effectiveTab !== activeTab) setActiveTab(effectiveTab)
      if (effectiveTab === 'products') {
        productsViewRef.current = productsView
        setProductsPage(productsView.page)
        setSearchQueryValue(productsView.query)
        // Canonical links keep the page and search when refreshing or returning from an editor.
        syncAdminUrl(effectiveTab, editId, isNew, true, productsView)
      }

      if (editId) {
        setIsModalOpen(false)
        setEditingItem(null)
        openItemById(effectiveTab, editId, true)
      } else if (isNew) {
        setLoading(false)
        populateForm(null, effectiveTab)
        setIsModalOpen(true)
      } else {
        setLoading(false)
        setIsModalOpen(false)
        setEditingItem(null)
        if (!params.has('tab')) syncAdminUrl(effectiveTab, null, false, true)
      }
    })
  }, [isLoggedIn, adminSearch])

  useEffect(() => {
    if (activeTab === 'whatsapp' && isLoggedIn) {
      queueMicrotask(() => {
        fetchWhatsappStatus().catch(() => {})
      })
      const interval = setInterval(() => {
        fetchWhatsappStatus().catch(() => {})
      }, 3000)
      return () => clearInterval(interval)
    }
  }, [activeTab, isLoggedIn])

  useEffect(() => {
    if (isLoggedIn) {
      queueMicrotask(() => {
        fetchData().catch(() => {})
      })
    }
    return () => { dataRequestRef.current++ }
  }, [activeTab, isLoggedIn, productsPage, activeTab === 'products' ? searchQuery : ''])

  useEffect(() => {
    if (isLoggedIn) fetchMeta().catch(() => {})
  }, [activeTab, isLoggedIn])

  return {
    showAlert,
    showConfirm,
    BACKEND_API,
    isLoggedIn,
    setIsLoggedIn,
    username,
    setUsername,
    password,
    setPassword,
    activeTab,
    setActiveTab,
    isSidebarOpen,
    setIsSidebarOpen,
    data,
    visibleData,
    productsPage,
    productsPageSize: PRODUCTS_PAGE_SIZE,
    productsTotal,
    productsPageCount,
    handleProductsPageChange,
    categories,
    brands,
    productsList,
    loading,
    isAILoading,
    isSEOLoading,
    isTranslatingLoading,
    uploading,
    setUploading,
    brandUploading,
    isModalOpen,
    setIsModalOpen,
    editingItem,
    formData,
    setFormData,
    supplementFactsList,
    setSupplementFactsList,
    sizesPricesList,
    setSizesPricesList,
    faqsList,
    setFaqsList,
    productSpecsObj,
    setProductSpecsObj,
    keyInfoObj,
    setKeyInfoObj,
    certificationsObj,
    setCertificationsObj,
    dosageCalculatorObj,
    setDosageCalculatorObj,
    stats,
    brandSearch,
    setBrandSearch,
    showBrandSuggestions,
    setShowBrandSuggestions,
    searchQuery,
    setSearchQuery,
    adminToken,
    whatsappStatus,
    wsLoading,
    adminEmail,
    setAdminEmail,
    adminName,
    setAdminName,
    adminPassword,
    setAdminPassword,
    logs,
    selectedOrderForWaybill,
    setSelectedOrderForWaybill,
    selectedOrderForDetails,
    setSelectedOrderForDetails,
    mainFileInputRef,
    galleryFileInputRef,
    brandLogoRef,
    excelInputRef,
    excelImporting,
    excelImportJobId,
    handleExcelImport,
    handleClearExcelImport,
    addLog,
    getAuthHeaders,
    fetchWithAdminAuth,
    uploadAdminImage,
    fetchWhatsappStatus,
    fetchStats,
    fetchData,
    fetchMeta,
    handleLogin,
    handleLogout,
    handleDelete,
    handleShipToAramex,
    handleWhatsappLogout,
    handleFileUpload,
    handleOpenModal,
    handleCloseModal,
    handleTabChange,
    handleOpenOrderDetails,
    handleCloseOrderDetails,
    handleOpenOrderWaybill,
    handleCloseOrderWaybill,
    handleAIFill,
    handleAutoTranslate,
    handleSEOAI,
    handleTipAI,
    handleSaveAdminSettings,
    handleSave,
    filteredBrands,
    rowSeoLoading,
    handleProductRowSEO,
    backupLoading,
    backupTypeLoading,
    backupJob,
    restoreLoading,
    handleDownloadBackup,
    handleRestoreBackup,
    cleanLoading,
    handleCleanBase64Images,
    aiProvider,
    handleAiProviderChange,
    resendApiKey,
    setResendApiKey,
    fromEmail,
    setFromEmail,
    fromName,
    setFromName,
    whatsappNumber,
    setWhatsappNumber,
    receivingNumber,
    setReceivingNumber,
    adminNotificationEmail,
    setAdminNotificationEmail,
    testRecipient,
    setTestRecipient,
    testEmailLoading,
    settingsSaveLoading,
    handleSaveGeneralSettings,
    handleSendTestEmail,
    shippingRates,
    setShippingRates,
    returnPolicy,
    setReturnPolicy,
    tabs: ADMIN_TABS
  }
}
