'use client'

import React, { useState } from 'react'
import { X, Globe, CheckCircle2, Loader2 } from 'lucide-react'
import type { SeoSettingsState } from '../types'

interface SeoSettingsModalProps {
  open: boolean
  initialSettings: SeoSettingsState | null
  onClose: () => void
  onSave: (payload: Partial<SeoSettingsState>) => Promise<void>
  saving: boolean
}

export default function SeoSettingsModal({ open, initialSettings, onClose, onSave, saving }: SeoSettingsModalProps) {
  const [form, setForm] = useState<SeoSettingsState>(() =>
    initialSettings
      ? { ...initialSettings }
      : {
          seo_search_country: 'eg',
          seo_enable_google_web: true,
          seo_enable_google_shop: true,
          seo_enable_ddg: true,
          seo_enable_yahoo: true,
          seo_enable_wiki_news: true,
        }
  )

  if (!open) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(form)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <form onSubmit={submit} className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Globe size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">إعدادات البحث المجاني في Google والمصادر المفتوحة</h2>
              <p className="text-[11px] font-bold text-slate-400">يعمل النظام مجاناً 100% عبر مصادره المفتوحة بدون أي مفاتيح AI أو اشتراكات مدفوعة</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-200/60 text-slate-500 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="space-y-1">
            <label className="text-[11px] font-black text-slate-600 block">الدولة المستهدفة في اقتراحات بحث Google</label>
            <select
              value={form.seo_search_country}
              onChange={(e) => setForm({ ...form, seo_search_country: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="eg">مصر (eg) — الافتراضي</option>
              <option value="sa">السعودية (sa)</option>
              <option value="ae">الإمارات (ae)</option>
              <option value="kw">الكويت (kw)</option>
              <option value="jo">الأردن (jo)</option>
              <option value="us">الولايات المتحدة (us / إنجليزي عالمي)</option>
              <option value="gb">المملكة المتحدة (gb)</option>
            </select>
          </div>

          <div className="space-y-2.5 pt-2">
            <p className="text-[11px] font-black text-slate-600">مصادر البحث المجانية المفتوحة المفعّلة:</p>
            {[
              {
                key: 'seo_enable_google_web' as const,
                title: 'Google Search Autocomplete (عربي وإنجليزي)',
                desc: 'جلب كلمات البحث الواقعية والأسعار وأسئلة الباحثين المباشرة من إكمال جوجل التلقائي.',
              },
              {
                key: 'seo_enable_google_shop' as const,
                title: 'Google Shopping Suggest',
                desc: 'استخراج عبارات التسوق والمقارنة التجارية التي يكتبها المشترون في جوجل للتسوق.',
              },
              {
                key: 'seo_enable_ddg' as const,
                title: 'DuckDuckGo Open Suggest',
                desc: 'مقترحات بحث مفتوحة إضافية بدون تتبع لدعم الكلمات الإنجليزية والتركيزات.',
              },
              {
                key: 'seo_enable_yahoo' as const,
                title: 'Yahoo Search Suggest',
                desc: 'توسيع مفردات المكملات والبدائل من نتائج الإكمال المفتوح.',
              },
              {
                key: 'seo_enable_wiki_news' as const,
                title: 'Wikipedia OpenSearch + Google News RSS',
                desc: 'جلب مراجع وصفحات ويب عامة موثوقة مرتبطة بالمادة الفعالة وأحدث العناوين المفتوحة.',
              },
            ].map((item) => (
              <label key={item.key} className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-emerald-50/40">
                <input
                  type="checkbox"
                  checked={Boolean(form[item.key])}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                  className="mt-1 w-4 h-4 accent-emerald-600 cursor-pointer"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-black text-slate-800 block">{item.title}</span>
                  <span className="text-[11px] font-medium text-slate-500 block">{item.desc}</span>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-black text-slate-600 cursor-pointer">
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
            <span>حفظ الإعدادات</span>
          </button>
        </div>
      </form>
    </div>
  )
}
