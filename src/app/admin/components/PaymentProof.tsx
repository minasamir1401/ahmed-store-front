'use client'

import { useEffect, useRef, useState } from 'react'
import { useModal } from '@/context/ModalContext'

type AdminConnection = { api: string; token: string | null }

export function PaymentProofPreview({ api, token, orderId }: AdminConnection & { orderId: string }) {
  const { showAlert } = useModal()
  const [imageUrl, setImageUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl) }, [imageUrl])

  async function openProof() {
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const response = await fetch(`${api}/api/orders/${encodeURIComponent(orderId)}/payment-proof`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
        signal: controller.signal,
      })
      if (!response.ok || response.headers.get('content-type') !== 'image/webp') {
        throw new Error(response.status === 404 ? 'صورة إثبات التحويل لم تعد موجودة.' : 'تعذر فتح صورة إثبات التحويل.')
      }
      const blob = await response.blob()
      if (!controller.signal.aborted) setImageUrl(URL.createObjectURL(blob))
    } catch (error) {
      if (!controller.signal.aborted) await showAlert(error instanceof Error ? error.message : 'تعذر فتح الصورة')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  return (
    <section className="m-4 rounded-2xl border border-slate-200 p-4" aria-label="إثبات التحويل">
      <button type="button" disabled={loading} onClick={imageUrl ? () => setImageUrl('') : openProof} className="font-bold text-emerald-700 disabled:opacity-50">
        {loading ? 'جاري تحميل الصورة…' : imageUrl ? 'إخفاء صورة إثبات التحويل' : 'عرض صورة إثبات التحويل'}
      </button>
      {imageUrl && <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="mt-3 block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="صورة إيصال التحويل" className="max-h-[65vh] w-auto object-contain" />
      </a>}
    </section>
  )
}

export function DeletePaymentProofs({ api, token, onDeleted }: AdminConnection & { onDeleted: () => void }) {
  const { showAlert, showConfirm } = useModal()
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)

  async function deleteProofs(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!from || !to || from > to || busy) return
    setBusy(true)
    try {
      if (!await showConfirm(`سيتم حذف صور إثبات التحويل نهائيًا من ${from} إلى ${to}، شاملًا اليومين بتوقيت القاهرة. هل تؤكد الحذف؟`, 'تأكيد حذف صور الطلبات')) return
      const response = await fetch(`${api}/api/orders/payment-proofs`, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ from, to }),
      })
      if (!response.ok) throw new Error('تعذر حذف صور الطلبات.')
      const { count } = await response.json()
      onDeleted()
      setOpen(false)
      await showAlert(count ? `تم حذف ${count} من صور إثبات التحويل.` : 'لا توجد صور في التواريخ المحددة.')
    } catch {
      await showAlert('تعذر حذف صور الطلبات. حاول مرة أخرى.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button type="button" disabled={busy} onClick={() => setOpen(!open)} className="rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-bold text-red-700" aria-expanded={open}>
        حذف صور الطلبات
      </button>
      {open && <form onSubmit={deleteProofs} className="mt-2 flex flex-wrap items-end gap-2 text-xs">
        <label className="grid gap-1">من تاريخ الرفع<input type="date" required value={from} max={to || undefined} disabled={busy} onChange={event => setFrom(event.target.value)} className="rounded border p-2" /></label>
        <label className="grid gap-1">إلى تاريخ الرفع<input type="date" required value={to} min={from || undefined} disabled={busy} onChange={event => setTo(event.target.value)} className="rounded border p-2" /></label>
        <button type="submit" disabled={busy || !from || !to || from > to} className="rounded bg-red-700 px-3 py-2 text-white disabled:opacity-50">مسح الصور</button>
      </form>}
    </div>
  )
}
