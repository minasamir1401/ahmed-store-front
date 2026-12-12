import { catalogApi } from '@/lib/catalog-index'
import React, { cache } from 'react'
import type { Metadata } from 'next'
import HomeClient from './HomeClient'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { getProductUrlParam } from '@/lib/slug'
import { absoluteProductImageUrl } from '@/lib/product-images'

export const revalidate = 120

// Fetch slim homepage slices server-side so SSR HTML stays fast and compact.
const getHomeData = cache(async () => {
  const baseUrl = catalogApi()
  if (!baseUrl) {
    return { products: [], hero: null, categories: [], articles: [] }
  }

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  try {
    const [homeRes, articlesRes] = await Promise.all([
      fetch(`${cleanUrl}/api/home`, { next: { revalidate: 120 } }),
      fetch(`${cleanUrl}/api/medical-tips`, { next: { revalidate: 300 } }).catch(() => null),
    ])

    const articles = articlesRes && articlesRes.ok ? await articlesRes.json() : []

    if (homeRes && homeRes.ok) {
      const data = await homeRes.json()
      return {
        products: Array.isArray(data?.products) ? data.products : [],
        hero: data?.hero || null,
        categories: Array.isArray(data?.categories) ? data.categories : [],
        articles: Array.isArray(articles) ? articles : [],
      }
    }

    // Graceful fallback if `/api/home` is temporarily unavailable.
    const [productsRes, heroRes, categoriesRes] = await Promise.all([
      fetch(`${cleanUrl}/api/products?page=1&limit=48`, { next: { revalidate: 120 } }),
      fetch(`${cleanUrl}/api/hero`, { next: { revalidate: 300 } }),
      fetch(`${cleanUrl}/api/categories`, { next: { revalidate: 300 } }),
    ])
    const prodJson = productsRes && productsRes.ok ? await productsRes.json() : {}
    const products = Array.isArray(prodJson) ? prodJson : (Array.isArray(prodJson?.items) ? prodJson.items : [])
    const hero = heroRes && heroRes.ok ? await heroRes.json() : null
    const categories = categoriesRes && categoriesRes.ok ? await categoriesRes.json() : []

    return { products, hero, categories, articles: Array.isArray(articles) ? articles : [] }
  } catch (e) {
    console.error('Error fetching home page data on server:', e)
    return { products: [], hero: null, categories: [], articles: [] }
  }
})

import { publicPageMetadata } from '@/lib/site-metadata'

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()
  const title = 'متجر المكملات الغذائية والفيتامينات في مصر'
  const description = 'تصفح الفيتامينات والمعادن والمكملات الغذائية في مصر من ذا فيتا هوب. قارن الأسعار وأحجام العبوات وتعرف على المنتجات المتاحة حسب القسم والماركة.'
  return publicPageMetadata({
    isEn,
    title: isEn ? 'Vitamins and supplements in Egypt' : title,
    description: isEn ? 'Shop vitamins, minerals and sports nutrition in Egypt. Browse brands, compare pack sizes and check current prices.' : description,
    path: '/',
    siteUrl,
  })
}

export default async function Home({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const [{ products, hero, categories, articles }, siteUrl] = await Promise.all([
    getHomeData(),
    getServerSiteUrl()
  ])

  const lightweightProducts = Array.isArray(products)
    ? products.map((p: any) => ({
        id: p.id,
        title: p.title,
        titleEn: p.titleEn || null,
        price: p.price,
        oldPrice: p.oldPrice || null,
        image: p.image,
        images: p.image ? null : (p.images || null),
        updatedAt: p.updatedAt || null,
        imageUpdatedAt: p.imageUpdatedAt || null,
        imageAlt: p.imageAlt || null,
        imageWidth: p.imageWidth || null,
        imageHeight: p.imageHeight || null,
        tag: p.tag || null,
        discountType: p.discountType || null,
        discountValue: p.discountValue || null,
        categoryId: p.categoryId,
        brandId: p.brandId || null,
        createdAt: p.createdAt
      }))
    : []

  const homeItemListSchema = lightweightProducts.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": isEn ? "New at The VitaHub" : "أحدث المكملات الغذائية والفيتامينات في The VitaHub",
    "numberOfItems": Math.min(12, lightweightProducts.length),
    "itemListElement": lightweightProducts.slice(0, 12).map((p: any, idx: number) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": (isEn && p.titleEn) || p.title,
      "url": `${siteUrl}/product/${getProductUrlParam(p)}${suffix}`,
      "image": p.image ? absoluteProductImageUrl(p.image, siteUrl) : `${siteUrl}/logo-header.jpg`
    }))
  } : null

  return (
    <>
      {homeItemListSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeItemListSchema) }}
        />
      )}
      <HomeClient
        initialProducts={lightweightProducts}
        initialHero={hero}
        initialCategories={categories}
        initialArticles={articles}
      />
    </>
  )
}
