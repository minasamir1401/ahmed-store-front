import React from 'react'
import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { Truck, MapPin, ShieldCheck, Clock } from 'lucide-react'
import { catalogApi } from '@/lib/catalog-index'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getServerSiteUrl } from '@/lib/seo'
import { translations, translateText } from '@/lib/translations'

export const revalidate = 300

type PageProps = { searchParams: Promise<{ lang?: string }> }

async function getShippingRates(): Promise<Record<string, number>> {
  const baseUrl = catalogApi()
  if (!baseUrl) return {}

  try {
    const res = await fetch(`${baseUrl}/api/settings`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return {}
    const data = await res.json()
    if (!data?.shipping_rates) return {}
    const parsed = JSON.parse(data.shipping_rates)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  return publicPageMetadata({
    isEn,
    siteUrl,
    title: isEn ? 'Shipping & Delivery Policy' : 'الشحن والتوصيل',
    description: isEn
      ? 'Learn about The VitaHub shipping policy across Egypt, delivery times (24-48h Cairo & Giza, 2-4 days other governorates), and free shipping threshold.'
      : 'تعرف على سياسة الشحن والتوصيل من The VitaHub داخل محافظات مصر، مدة التوصيل، تكلفة الشحن وخطوات استلام الطلب.',
    path: '/shipping',
  })
}

export default async function ShippingPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const lang = isEn ? 'en' : 'ar'
  const dir = isEn ? 'ltr' : 'rtl'
  const rates = await getShippingRates()
  const rateEntries = Object.entries(rates)
  const policyLines = translations[lang].policy_shipping_content.split('\n').filter((line) => line.trim())

  return (
    <>
      <Header />
      <main id="main-content" className="min-h-screen bg-slate-50 font-cairo" dir={dir}>
        <div className="pt-20 pb-16 px-4 max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4 mb-10">
            <div className="bg-blue-100 text-blue-600 w-16 h-16 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
              <Truck size={32} />
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-slate-800">
              {isEn ? 'Shipping & Delivery Policy' : 'أسعار الشحن والتوصيل'}
            </h1>
            <p className="text-slate-500 font-bold max-w-lg mx-auto">
              {isEn
                ? 'Fast, temperature-aware delivery across all Egyptian governorates at clear rates.'
                : 'نسعى دائماً لتوفير أسرع خدمة توصيل وبأفضل الأسعار لجميع محافظات ومراكز الجمهورية.'}
            </p>
          </div>

          <div className="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm border border-slate-100 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex items-start gap-3">
                <Clock size={20} className="text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-black text-sm text-slate-800">
                    {isEn ? 'Estimated Delivery Time' : 'مدة التوصيل المتوقعة'}
                  </h2>
                  <p className="text-xs text-slate-600 font-semibold mt-1">
                    {isEn
                      ? '24-48 working hours in Cairo & Giza, and 2-4 working days for other governorates.'
                      : '24-48 ساعة عمل داخل القاهرة والجيزة، ومن 2 إلى 4 أيام عمل لباقي المحافظات.'}
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start gap-3">
                <ShieldCheck size={20} className="text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-black text-sm text-slate-800">
                    {isEn ? 'Free Shipping & Safe Packaging' : 'الشحن المجاني والتغليف الآمن'}
                  </h2>
                  <p className="text-xs text-slate-600 font-semibold mt-1">
                    {isEn
                      ? 'Free shipping on orders over 2000 EGP with cold-controlled storage and packaging.'
                      : 'شحن مجاني للطلبات فوق 2000 ج.م مع تغليف احترافي وحفظ مبرد للمكملات.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-slate-700 font-semibold text-sm leading-relaxed border-t border-slate-100 pt-6">
              {policyLines.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>

            {rateEntries.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <h2 className="text-lg font-black text-slate-800">
                  {isEn ? 'Shipping Rates by Area' : 'أسعار الشحن حسب المنطقة'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {rateEntries.map(([loc, price]) => (
                    <div key={loc} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="bg-white p-2 rounded-xl text-blue-500 shadow-sm">
                          <MapPin size={18} />
                        </div>
                        <span className="font-bold text-slate-700">{isEn ? translateText(loc, 'en') : loc}</span>
                      </div>
                      <span className="font-black text-blue-600 text-lg bg-blue-100 px-3 py-1 rounded-lg">
                        {price} {isEn ? 'EGP' : 'ج.م'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}