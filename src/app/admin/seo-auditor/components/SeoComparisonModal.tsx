'use client'

import React, { useState } from 'react'
import { X, RotateCcw, Loader2, Sparkles, Search, Link2, Layers, AlertTriangle, CheckCircle2, Globe } from 'lucide-react'
import type { AuditProductItem, ProductSuggestionState, SuggestionProposal } from '../types'

interface SeoComparisonModalProps {
  product: AuditProductItem | null
  proposalState?: ProductSuggestionState
  onClose: () => void
  onSaveDraft: (productId: string, edited: SuggestionProposal) => void
  onApproveOne: (productId: string, edited: SuggestionProposal) => Promise<void>
  onRejectOne: (productId: string) => void
  onRegenerateOne: (productId: string) => Promise<void>
  isBusy: boolean
}

export default function SeoComparisonModal({
  product,
  proposalState,
  onClose,
  onSaveDraft,
  onApproveOne,
  onRejectOne,
  onRegenerateOne,
  isBusy,
}: SeoComparisonModalProps) {
  const [draft, setDraft] = useState<SuggestionProposal>(() => {
    if (proposalState?.suggestion) {
      return { ...proposalState.suggestion }
    }
    if (product) {
      return {
        seoTitle: product.currentSeo.seoTitle || product.title,
        seoTitleEn: product.currentSeo.seoTitleEn || product.titleEn || '',
        seoDesc: product.currentSeo.seoDesc || '',
        seoDescEn: product.currentSeo.seoDescEn || '',
        seoKeywords: product.currentSeo.seoKeywords || '',
        seoKeywordsEn: product.currentSeo.seoKeywordsEn || '',
        desc: product.currentSeo.desc || '',
        imageAlt: product.currentSeo.imageAlt || '',
      }
    }
    return {
      seoTitle: '',
      seoTitleEn: '',
      seoDesc: '',
      seoDescEn: '',
      seoKeywords: '',
      seoKeywordsEn: '',
      desc: '',
      imageAlt: '',
    }
  })

  if (!product) return null

  const updateField = (key: keyof SuggestionProposal, value: string) => {
    const next = { ...draft, [key]: value }
    setDraft(next)
    onSaveDraft(product.id, next)
  }

  const relationBadge = (type: string) => {
    if (type === 'potential_duplicate' || type === 'duplicate_warning') {
      return { label: 'تحذير تكرار (duplicate_warning)', cls: 'bg-red-100 text-red-700 border-red-200' }
    }
    if (type === 'variant_difference') return { label: 'نسخة/تركيز أو حجم مختلف', cls: 'bg-sky-100 text-sky-700 border-sky-200' }
    return { label: 'منتج مشابه / مكمل ذو صلة', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6 overflow-y-auto" dir="rtl">
      <div className="bg-white w-full max-w-6xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4 bg-slate-50/70">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
                تقييم SEO الحالي: {product.score}/100
              </span>
              {proposalState?.projectedAudit && (
                <span className="px-3 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-800">
                  التقييم المتوقع: {proposalState.projectedAudit.score}/100
                </span>
              )}
              {product.brandName && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                  {product.brandName}
                </span>
              )}
              {product.categoryName && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700">
                  {product.categoryName}
                </span>
              )}
              {proposalState && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800">
                  {proposalState.searchMode === 'manual'
                    ? 'تعديل يدوي موثق'
                    : proposalState.sourcesUsed?.length
                      ? `مصادر مستخدمة (${proposalState.sourcesUsed.length})`
                      : 'اقتراح من بيانات المنتج'}
                </span>
              )}
              {proposalState?.matchedLabel && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-100 text-sky-800" dir="ltr">
                  {proposalState.matchedLabel.source} #{proposalState.matchedLabel.id}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">{product.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-8 flex-1">
          {proposalState?.verification?.notice && (
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3.5 text-xs font-bold text-sky-900 flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-sky-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-black block">ملاحظة التحقق والمصادر:</span>
                <span>{proposalState.verification.notice}</span>
              </div>
            </div>
          )}

          {/* SERP Live Preview (Before vs After) */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-1.5">
              <span className="text-[10px] font-black text-slate-500 block">معاينة نتيجة البحث في Google — قبل التحسين</span>
              <p className="text-[11px] text-emerald-700 font-medium truncate" dir="ltr">
                {product.canonicalUrl || `https://the-vitahub.com/product/${product.id}`}
              </p>
              <h4 className="text-sm font-bold text-[#1a0dab] line-clamp-1">
                {product.currentSeo.seoTitle || product.renderedMetaTitle || product.title} | The VitaHub
              </h4>
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {product.currentSeo.seoDesc || 'وصف Meta غير مضاف — يعتمد Google على مقتطف تلقائي من الصفحة.'}
              </p>
            </div>
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 space-y-1.5">
              <span className="text-[10px] font-black text-emerald-700 block">معاينة نتيجة البحث في Google — بعد التحسين</span>
              <p className="text-[11px] text-emerald-700 font-medium truncate" dir="ltr">
                {product.canonicalUrl || `https://the-vitahub.com/product/${product.id}`}
              </p>
              <h4 className="text-sm font-bold text-[#1a0dab] line-clamp-1">
                {draft.seoTitle || product.title} | The VitaHub
              </h4>
              <p className="text-xs text-slate-700 line-clamp-2 leading-relaxed">
                {draft.seoDesc || product.currentSeo.seoDesc || ''}
              </p>
            </div>
          </section>

          {/* Issues Breakdown */}
          {product.issues.length > 0 && (
            <section className="bg-amber-50/60 border border-amber-200/70 rounded-2xl p-4 space-y-2.5">
              <h3 className="text-xs font-black text-amber-900 flex items-center gap-2">
                <AlertTriangle size={15} className="text-amber-600" />
                <span>تفاصيل وأسباب التقييم ({product.issues.length} ملاحظة)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.issues.map((issue, idx) => (
                  <div key={idx} className="bg-white rounded-xl p-2.5 border border-amber-100 flex items-start justify-between gap-2 text-xs">
                    <div>
                      <span className="font-black text-slate-700 ml-1">[{issue.area}]</span>
                      <span className="font-medium text-slate-600">{issue.message}</span>
                    </div>
                    <span className="text-[10px] font-black text-red-600 bg-red-50 px-2 py-0.5 rounded-lg shrink-0">-{issue.penalty}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Side-by-Side Comparison + Manual Editor */}
          {(draft.features || draft.usage || draft.ingredients || draft.dosageCalculator) && (
            <section className="bg-emerald-50/40 border border-emerald-200/70 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-black text-emerald-900 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600" />
                <span>حقائق تكميلية ومطابقات الجرعة الذكية جاهزة للاعتماد</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {draft.features && (
                  <div className="bg-white p-3 rounded-xl border border-emerald-100 space-y-1">
                    <span className="font-black text-emerald-800 block">المزايا الموثقة:</span>
                    <p className="text-slate-600 whitespace-pre-line max-h-28 overflow-y-auto">{draft.features}</p>
                  </div>
                )}
                {draft.usage && (
                  <div className="bg-white p-3 rounded-xl border border-emerald-100 space-y-1">
                    <span className="font-black text-emerald-800 block">طريقة الاستخدام:</span>
                    <p className="text-slate-600 whitespace-pre-line max-h-28 overflow-y-auto">{draft.usage}</p>
                  </div>
                )}
                {draft.ingredients && (
                  <div className="bg-white p-3 rounded-xl border border-emerald-100 space-y-1">
                    <span className="font-black text-emerald-800 block">المكونات الفعالة:</span>
                    <p className="text-slate-600 whitespace-pre-line max-h-28 overflow-y-auto">{draft.ingredients}</p>
                  </div>
                )}
                {draft.dosageCalculator?.enabled && (
                  <div className="bg-white p-3 rounded-xl border border-emerald-100 space-y-1">
                    <span className="font-black text-emerald-800 block">توصيات الجرعة الذكية ({draft.dosageCalculator.rules?.length || 0} أهداف):</span>
                    <p className="text-slate-600">{draft.dosageCalculator.title}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Sparkles size={16} className="text-emerald-600" />
              <span>مقارنة البيانات القديمة مع الاقتراحات الجديدة (يمكنك التعديل يدوياً قبل الموافقة)</span>
            </h3>

            {[
              {
                key: 'seoTitle' as const,
                label: 'Meta Title (عربي)',
                oldVal: product.currentSeo.seoTitle || product.renderedMetaTitle || '(يعتمد على عنوان العرض)',
                rawCurrent: product.currentSeo.seoTitle || '',
                dir: 'rtl' as const,
                idealHint: 'المثالي: 25–62 حرفاً',
                minLen: 25,
                maxLen: 62,
                multiline: false,
              },
              {
                key: 'seoTitleEn' as const,
                label: 'Meta Title (English)',
                oldVal: product.currentSeo.seoTitleEn || product.currentSeo.titleEn || '(غير محدد)',
                rawCurrent: product.currentSeo.seoTitleEn || '',
                dir: 'ltr' as const,
                idealHint: 'Ideal: 25–62 chars',
                minLen: 25,
                maxLen: 62,
                multiline: false,
              },
              {
                key: 'seoDesc' as const,
                label: 'Meta Description (عربي)',
                oldVal: product.currentSeo.seoDesc || '(غير موجود)',
                rawCurrent: product.currentSeo.seoDesc || '',
                dir: 'rtl' as const,
                idealHint: 'المثالي: 120–160 حرفاً',
                minLen: 120,
                maxLen: 160,
                multiline: true,
              },
              {
                key: 'seoDescEn' as const,
                label: 'Meta Description (English)',
                oldVal: product.currentSeo.seoDescEn || '(غير موجود)',
                rawCurrent: product.currentSeo.seoDescEn || '',
                dir: 'ltr' as const,
                idealHint: 'Ideal: 120–160 chars',
                minLen: 120,
                maxLen: 160,
                multiline: true,
              },
              {
                key: 'seoKeywords' as const,
                label: 'الكلمات المفتاحية (عربي)',
                oldVal: product.currentSeo.seoKeywords || '(غير موجودة)',
                rawCurrent: product.currentSeo.seoKeywords || '',
                dir: 'rtl' as const,
                idealHint: 'المثالي: 6–10 كلمات مركزة بدون حشو',
                multiline: true,
              },
              {
                key: 'seoKeywordsEn' as const,
                label: 'SEO Keywords (English)',
                oldVal: product.currentSeo.seoKeywordsEn || '(غير موجودة)',
                rawCurrent: product.currentSeo.seoKeywordsEn || '',
                dir: 'ltr' as const,
                idealHint: '6–10 focused terms',
                multiline: true,
              },
              {
                key: 'imageAlt' as const,
                label: 'Image ALT Text (وصف الصورة)',
                oldVal: product.currentSeo.imageAlt || '(غير موجود)',
                rawCurrent: product.currentSeo.imageAlt || '',
                dir: 'rtl' as const,
                idealHint: 'المثالي: 20–125 حرفاً',
                minLen: 20,
                maxLen: 125,
                multiline: false,
              },
              {
                key: 'desc' as const,
                label: 'وصف المنتج (Product Description)',
                oldVal: product.currentSeo.desc || '(غير موجود)',
                rawCurrent: product.currentSeo.desc || '',
                dir: 'rtl' as const,
                idealHint: 'محتوى أصلي طبيعي ومفيد للمشتري',
                multiline: true,
                rows: 4,
              },
            ].map((field) => {
              const newValue = String(draft[field.key] || '')
              const isChanged = newValue.trim() !== String(field.rawCurrent || '').trim()
              const inRange = (!field.minLen || newValue.length >= field.minLen) && (!field.maxLen || newValue.length <= field.maxLen)
              return (
                <div key={field.key} className="grid grid-cols-1 lg:grid-cols-2 gap-3 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                  {/* Old */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-black text-slate-500">
                      <span>البيانات الحالية — {field.label}</span>
                      <span className="tabular-nums text-[10px] text-slate-400">{String(field.oldVal).length} حرف</span>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-slate-200/70 text-xs text-slate-600 leading-relaxed min-h-[44px] max-h-36 overflow-y-auto whitespace-pre-line" dir={field.dir}>
                      {field.oldVal}
                    </div>
                  </div>

                  {/* New Editable */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-black text-emerald-700">
                      <span className="flex items-center gap-1.5">
                        <span>المقترح الجديد — {field.label}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${isChanged ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-600'}`}>
                          {isChanged ? 'معدّل' : 'مطابق للحالي'}
                        </span>
                      </span>
                      <span className={`tabular-nums text-[10px] ${inRange ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {newValue.length} حرف | {field.idealHint}
                      </span>
                    </div>
                    {field.multiline ? (
                      <textarea
                        rows={field.rows || 2}
                        value={newValue}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        dir={field.dir}
                        className="w-full bg-white rounded-xl p-3 border border-emerald-200 focus:border-emerald-500 text-xs font-bold text-slate-800 leading-relaxed outline-none"
                      />
                    ) : (
                      <input
                        type="text"
                        value={newValue}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        dir={field.dir}
                        className="w-full bg-white rounded-xl p-3 border border-emerald-200 focus:border-emerald-500 text-xs font-bold text-slate-800 outline-none"
                      />
                    )}
                  </div>
                </div>
              )
            })}
          </section>

          {/* Keyword Research & Internal Linking */}
          {proposalState && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-black text-indigo-900 flex items-center gap-2">
                  <Search size={15} className="text-indigo-600" />
                  <span>بحث الكلمات المفتاحية ونية البحث (بيانات حقيقية فقط)</span>
                </h3>
                <p className="text-[11px] font-bold text-indigo-700/80">{proposalState.research.dataSourceNote}</p>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-black text-slate-700">الكلمة الرئيسية: </span>
                    <span className="bg-white px-2.5 py-0.5 rounded-lg border border-indigo-100 font-bold text-indigo-800">
                      {proposalState.research.primaryKeyword}
                    </span>
                  </div>
                  <div>
                    <span className="font-black text-slate-700">نية البحث: </span>
                    <span className="text-slate-600 font-bold">{proposalState.research.searchIntent}</span>
                  </div>
                  {proposalState.research.longTailKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="font-black text-slate-700">كلمات طويلة الذيل:</span>
                      {proposalState.research.longTailKeywords.map((kw, i) => (
                        <span key={i} className="bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700">{kw}</span>
                      ))}
                    </div>
                  )}
                  {proposalState.research.googleWebSuggestions?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="font-black text-slate-700">اقتراحات الإكمال التلقائي من Google:</span>
                      {proposalState.research.googleWebSuggestions.map((kw, i) => (
                        <span key={i} className="bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 text-[11px] font-bold text-emerald-800">{kw}</span>
                      ))}
                    </div>
                  )}
                  {proposalState.research.googleShoppingSuggestions?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="font-black text-slate-700">مقترحات Google Shopping:</span>
                      {proposalState.research.googleShoppingSuggestions.map((kw, i) => (
                        <span key={i} className="bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-200 text-[11px] font-bold text-sky-800" dir="ltr">{kw}</span>
                      ))}
                    </div>
                  )}
                  {proposalState.research.otherOpenSuggestions?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="font-black text-slate-700">مصادر البحث المفتوحة (DuckDuckGo / Yahoo):</span>
                      {proposalState.research.otherOpenSuggestions.map((kw, i) => (
                        <span key={i} className="bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700" dir="ltr">{kw}</span>
                      ))}
                    </div>
                  )}
                  {proposalState.research.relatedQuestions.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="font-black text-slate-700 block">أسئلة متعلقة من Google وبيانات المنتج:</span>
                      <ul className="list-disc pr-4 space-y-1 text-[11px] text-slate-600 font-medium">
                        {proposalState.research.relatedQuestions.map((q, i) => <li key={i}>{q}</li>)}
                      </ul>
                    </div>
                  )}
                  {proposalState.research.openWebReferences?.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="font-black text-slate-700 flex items-center gap-1">
                        <Globe size={12} /> مراجع الويب المفتوحة:
                      </span>
                      <ul className="space-y-1 text-[11px]">
                        {proposalState.research.openWebReferences.map((c, i) => (
                          <li key={i} className="truncate text-indigo-700 font-bold">
                            <a href={c.link} target="_blank" rel="noopener noreferrer" className="hover:underline">
                              {c.source ? `[${c.source}] ` : ''}{c.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-black text-emerald-900 flex items-center gap-2">
                  <Link2 size={15} className="text-emerald-600" />
                  <span>اقتراحات الربط الداخلي وهيكل Schema</span>
                </h3>
                <div className="text-xs font-bold text-slate-700 bg-white p-2.5 rounded-xl border border-emerald-100">
                  نوع Schema: <span className="text-emerald-700 font-black">{product.schemaSummary.type}</span>
                  {product.schemaSummary.missing.length > 0 && (
                    <span className="block text-[11px] text-amber-700 mt-1">
                      حقول Schema الموصى باستكمالها: {product.schemaSummary.missing.join('، ')}
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {proposalState.internalLinks.map((lnk, idx) => (
                    <div key={idx} className={`bg-white p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${lnk.type === 'duplicate_warning' ? 'border-red-200' : 'border-emerald-100'}`}>
                      <div className="min-w-0">
                        <span className={`text-[10px] font-black block ${lnk.type === 'duplicate_warning' ? 'text-red-700' : 'text-emerald-700'}`}>{lnk.type}</span>
                        <span className="font-bold text-slate-800 block truncate">{lnk.anchor}</span>
                        <span className="text-[10px] text-slate-400 font-mono block truncate" dir="ltr">{lnk.url}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Smart Similarity Intelligence (Fuse.js + Attributes) */}
          {product.similarProducts.length > 0 && (
            <section className="bg-slate-50 border border-slate-200/70 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-2">
                <Layers size={15} className="text-sky-600" />
                <span>تحليل المنتجات المتشابهة بالبحث الذكي (الاسم + الماركة + التركيز + الحجم + الشكل)</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {product.similarProducts.map((sim) => {
                  const badge = relationBadge(sim.tag || sim.relationType)
                  return (
                    <div key={sim.id} className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${badge.cls}`}>{badge.label}</span>
                        <span className="text-[11px] font-black text-slate-500">تشابه النص: {sim.similarityScore}%</span>
                      </div>
                      <p className="font-black text-slate-800 line-clamp-1">{sim.title}</p>
                      {sim.differences.length > 0 && (
                        <p className="text-[11px] font-bold text-sky-700">
                          الاختلافات الفاصلة: {sim.differences.join(' | ')}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRegenerateOne(product.id)}
              className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isBusy ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
              <span>إعادة إنشاء الاقتراح</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRejectOne(product.id)}
              className="px-4 py-2.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <X size={14} />
              <span>رفض الاقتراح</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => onApproveOne(product.id, draft)}
            className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
          >
            {isBusy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={15} />}
            <span>موافقة وحفظ لهذا المنتج</span>
          </button>
        </div>
      </div>
    </div>
  )
}
