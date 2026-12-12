import { catalogApi } from '@/lib/catalog-index'
import React from 'react'
import { cache } from 'react'
import type { Metadata } from 'next'
import HealthTipsPageClient from './HealthTipsPageClient'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'

export const revalidate = 300

const getTips = cache(async () => {
  const baseUrl = catalogApi()
  if (!baseUrl) return []

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  try {
    const res = await fetch(`${cleanUrl}/api/medical-tips`, { next: { revalidate: 300 } })
    if (res.ok) {
      return await res.json()
    }
  } catch (e) {
    console.error('Error fetching tips on server:', e)
  }
  return []
})

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const title = "نصائح طبية ومقالات صحية تهمك"
  const description = "اقرأ نصائح طبية موثوقة ومقالات صحية ومعلومات مفصلة عن الفيتامينات والمكملات الغذائية من خبراء وأطباء The VitaHub."

  return publicPageMetadata({
    isEn,
    title: isEn ? 'Health and nutrition articles' : title,
    description: isEn ? 'Read articles on nutrition, vitamins, minerals and dietary supplements from The VitaHub.' : description,
    path: '/health-tips',
    siteUrl,
  })
}

export default async function HealthTipsPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const [tips, siteUrl] = await Promise.all([getTips(), getServerSiteUrl()])

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}/health-tips${suffix}#webpage`,
    "name": isEn ? "Health and nutrition articles" : "نصائح طبية ومقالات صحية | The VitaHub",
    "url": `${siteUrl}/health-tips${suffix}`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": Array.isArray(tips) ? tips.length : 0,
      "itemListElement": (Array.isArray(tips) ? tips : []).map((tip: any, idx: number) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": (isEn && tip.titleEn) || tip.title,
        "url": `${siteUrl}/health-tips/${tip.id}${suffix}`
      }))
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
      />
      <HealthTipsPageClient initialTips={tips} />
    </>
  )
}
