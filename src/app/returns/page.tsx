import React from 'react'
import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import LocalizedLink from '@/components/LocalizedLink'
import { ShieldCheck, ArrowLeft, ArrowRight } from 'lucide-react'
import { catalogApi } from '@/lib/catalog-index'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getServerSiteUrl } from '@/lib/seo'
import { translations } from '@/lib/translations'

export const revalidate = 300

type PageProps = { searchParams: Promise<{ lang?: string }> }

async function getConfiguredReturnPolicy(): Promise<string> {
  const baseUrl = catalogApi()
  if (!baseUrl) return ''

  try {
    const res = await fetch(`${baseUrl}/api/settings`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return ''
    const data = await res.json()
    return typeof data?.return_policy === 'string' ? data.return_policy.trim() : ''
  } catch {
    return ''
  }
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  return publicPageMetadata({
    isEn,
    siteUrl,
    title: isEn ? 'Returns & Exchange Policy' : 'سياسة الاستبدال والإرجاع',
    description: isEn
      ? 'Read The VitaHub 7-day returns and exchange policy for unopened original supplements and vitamins in Egypt.'
      : 'تعرف على سياسة الاستبدال والإرجاع في The VitaHub وشروط إرجاع المكملات والفيتامينات الأصلية خلال المدة المحددة.',
    path: '/returns',
  })
}

export default async function ReturnsPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const lang = isEn ? 'en' : 'ar'
  const dir = isEn ? 'ltr' : 'rtl'
  const configuredPolicy = await getConfiguredReturnPolicy()
  const useConfiguredPolicy = Boolean(configuredPolicy && (!isEn || !/[\u0600-\u06FF]/.test(configuredPolicy)))
  const policyText = useConfiguredPolicy ? configuredPolicy : translations[lang].policy_returns_content

  return (
    <>
      <Header />
      <main id="main-content" className="min-h-screen bg-slate-50 font-cairo" dir={dir}>
        <div className="pt-20 pb-16 px-4 max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4 mb-10">
            <div className="bg-emerald-100 text-emerald-600 w-16 h-16 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
              <ShieldCheck size={32} />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-slate-800">
              {isEn ? 'Returns & Exchange Policy' : 'سياسة الاستبدال والاسترجاع'}
            </h1>
            <p className="text-slate-500 font-bold max-w-lg mx-auto">
              {isEn
                ? 'We guarantee your full rights. Review our 7-day return and exchange terms for unopened authentic products.'
                : 'نحن نضمن لك حقوقك كاملة، تعرف على شروط وخطوات إرجاع المنتجات واسترداد أموالك بأمان.'}
            </p>
          </div>

          <div className="bg-white rounded-[2rem] p-6 md:p-10 shadow-sm border border-slate-100 leading-loose">
            <div className="text-slate-700 font-semibold whitespace-pre-wrap">
              {policyText}
            </div>

            <div className="mt-12 pt-8 border-t border-slate-100 flex justify-center">
              <LocalizedLink href="/" className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-6 py-3 rounded-xl font-bold transition-all">
                <span>{isEn ? 'Back to Home' : 'العودة للصفحة الرئيسية'}</span>
                {isEn ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
              </LocalizedLink>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}