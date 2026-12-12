'use client'

import React from 'react'
import { X, RotateCcw, History, Loader2, CheckCircle2 } from 'lucide-react'
import type { SeoHistoryItem } from '../types'

interface SeoHistoryModalProps {
  open: boolean
  history: SeoHistoryItem[]
  loading: boolean
  rollingBackId: string | null
  onClose: () => void
  onRollback: (logId: string) => Promise<void>
}

export default function SeoHistoryModal({
  open,
  history,
  loading,
  rollingBackId,
  onClose,
  onRollback,
}: SeoHistoryModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden max-h-[88vh] flex flex-col">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <History size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">سجل تعديلات SEO واستعادة البيانات القديمة</h2>
              <p className="text-[11px] font-bold text-slate-400">كل تعديل محفوظ بنسخة احتياطية فورية تتيح التراجع بنقرة واحدة</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-200/60 text-slate-500 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {loading ? (
            <div className="py-12 flex items-center justify-center text-slate-400 gap-2 text-xs font-bold">
              <Loader2 className="animate-spin" size={18} /> جاري تحميل سجل التعديلات...
            </div>
          ) : history.length === 0 ? (
            <div className="py-14 text-center text-slate-400 font-bold text-xs">
              لا توجد تعديلات SEO معتمدة مسجلة حتى الآن.
            </div>
          ) : (
            history.map((item) => {
              const isApply = item.action === 'SEO_AUDITOR_SNAPSHOT'
              return (
                <div key={item.id} className="bg-slate-50/70 border border-slate-200/70 rounded-2xl p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${isApply ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {isApply ? 'اعتماد تعديلات SEO' : 'تراجع واستعادة بيانات'}
                      </span>
                      <span className="font-black text-slate-800">{item.productTitle}</span>
                      <span className="text-[10px] text-slate-400 font-bold">بواسطة: {item.operatorEmail}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 font-bold">
                        {new Date(item.createdAt).toLocaleString('ar-EG')}
                      </span>
                      {isApply && (
                        item.reverted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-200 text-slate-600 text-[10px] font-black">
                            <CheckCircle2 size={12} /> تمت الاستعادة سابقاً
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={rollingBackId === item.id}
                            onClick={() => onRollback(item.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black cursor-pointer disabled:opacity-50"
                          >
                            {rollingBackId === item.id ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                            <span>استعادة البيانات القديمة</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {item.changedFields.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[10px] font-black text-slate-500">الحقول المعدّلة:</span>
                      {item.changedFields.map((f) => (
                        <span key={f} className="bg-white border border-slate-200 px-2 py-0.5 rounded-md text-[10px] font-mono text-slate-700">{f}</span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
