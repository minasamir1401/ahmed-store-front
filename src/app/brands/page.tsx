import { catalogApi } from '@/lib/catalog-index'
import React from 'react'
import { cache } from 'react'
import type { Metadata } from 'next'
import BrandsPageClient from './BrandsPageClient'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getBrandUrlParam } from '@/lib/slug'

export const revalidate = 300

const getBrands = cache(async () => {
  const baseUrl = catalogApi()
  if (!baseUrl) return []

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  try {
    const res = await fetch(`${cleanUrl}/api/brands`, { next: { revalidate: 3600 } })
    if (res.ok) {
      return await res.json()
    }
  } catch (e) {
    console.error('Error fetching brands on server:', e)
  }
  return []
})

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const title = "الماركات العالمية الأصلية"
  const description = "تصفح منتجات أفضل الماركات العالمية الأصلية 100% في مصر. بروتينات، فيتامينات، وأقوى الماركات المستوردة مع توصيل سريع."

  return publicPageMetadata({
    isEn,
    title: isEn ? 'Vitamin and supplement brands in Egypt' : title,
    description: isEn ? 'Explore the supplement brands available at The VitaHub and find their products, pack sizes and prices in Egypt.' : description,
    path: '/brands',
    siteUrl,
  })
}

export default async function BrandsPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const [brands, siteUrl] = await Promise.all([getBrands(), getServerSiteUrl()])

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}/brands${suffix}#webpage`,
    "name": isEn ? "Vitamin and supplement brands in Egypt" : "الماركات العالمية للمكملات الغذائية | The VitaHub",
    "url": `${siteUrl}/brands${suffix}`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": Array.isArray(brands) ? brands.length : 0,
      "itemListElement": (Array.isArray(brands) ? brands : []).map((b: any, idx: number) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": (isEn && b.nameEn) || b.name,
        "url": `${siteUrl}/brands/${getBrandUrlParam(b)}${suffix}`
      }))
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
      />
      <BrandsPageClient initialBrands={brands} />
    </>
  )
}
