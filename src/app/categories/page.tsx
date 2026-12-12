import { catalogApi } from '@/lib/catalog-index'
import React from 'react'
import { cache } from 'react'
import type { Metadata } from 'next'
import CategoriesPageClient from './CategoriesPageClient'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getCategoryUrlParam } from '@/lib/slug'

export const revalidate = 300

// Fetch categories server-side
const getCategories = cache(async () => {
  const baseUrl = catalogApi()
  if (!baseUrl) return []

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  try {
    const res = await fetch(`${cleanUrl}/api/categories`, { next: { revalidate: 3600 } })
    if (res.ok) {
      return await res.json()
    }
  } catch (e) {
    console.error('Error fetching categories on server:', e)
  }
  return []
})

// Dynamic metadata for the categories page
type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const title = "تصفح أقسام المكملات الغذائية والفيتامينات"
  const description = "تصفح كافة تصنيفات وأقسام المكملات الغذائية الأصلية 100% في مصر. فيتامينات، بروتينات جيم، حوارق دهون، وصحة عامة مع توصيل سريع."

  return publicPageMetadata({
    isEn,
    title: isEn ? 'Shop supplements by category in Egypt' : title,
    description: isEn ? 'Browse vitamins, minerals, sports nutrition and other supplements by category and compare products and prices in Egypt.' : description,
    path: '/categories',
    siteUrl,
  })
}

export default async function CategoriesPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const [categories, siteUrl] = await Promise.all([getCategories(), getServerSiteUrl()])

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}/categories${suffix}#webpage`,
    "name": isEn ? "Shop supplements by category in Egypt" : "أقسام المكملات الغذائية والفيتامينات | The VitaHub",
    "url": `${siteUrl}/categories${suffix}`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": Array.isArray(categories) ? categories.length : 0,
      "itemListElement": (Array.isArray(categories) ? categories : []).map((cat: any, idx: number) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": (isEn && cat.nameEn) || cat.name,
        "url": `${siteUrl}/categories/${getCategoryUrlParam(cat)}${suffix}`
      }))
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
      />
      <CategoriesPageClient initialCategories={categories} />
    </>
  )
}
