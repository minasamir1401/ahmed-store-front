import { notFound } from 'next/navigation'
import { catalogApi } from '@/lib/catalog-index'
import React from 'react'
import type { Metadata } from 'next'
import ProductsPageClient from './ProductsPageClient'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getProductUrlParam } from '@/lib/slug'
import { absoluteProductImageUrl } from '@/lib/product-images'

interface PageParams {
  searchParams: Promise<{
    lang?: string
    q?: string
    search?: string
    category?: string
    page?: string
    sortBy?: string
    sort?: string
    minPrice?: string
    maxPrice?: string
    brandId?: string
    brand?: string
  }>
}

const PRODUCTS_LIMIT = 24

async function getInitialProductsData(params: { page: number; category: string; search: string }) {
  const baseUrl = catalogApi()
  if (!baseUrl) {
    return { items: [], total: 0, maxPrice: 5000, categories: [], loaded: false }
  }
  const cleanUrl = baseUrl.replace(/\/+$/, '')
  const catQuery = params.category ? `&categoryId=${encodeURIComponent(params.category)}` : ''
  const searchQuery = params.search ? `&q=${encodeURIComponent(params.search)}` : ''
  try {
    const [prodRes, catRes] = await Promise.all([
      fetch(`${cleanUrl}/api/products?page=${params.page}&limit=${PRODUCTS_LIMIT}&sortBy=default${catQuery}${searchQuery}`, {
        next: { revalidate: 120 },
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`${cleanUrl}/api/categories`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      }),
    ])
    if (!prodRes.ok || !catRes.ok) {
      return { items: [], total: 0, maxPrice: 5000, categories: [], loaded: false }
    }
    const prodData = await prodRes.json()
    const catData = await catRes.json()
    return {
      items: Array.isArray(prodData?.items) ? prodData.items : [],
      total: Number(prodData?.total) || 0,
      maxPrice: Number(prodData?.maxPrice) || 5000,
      categories: Array.isArray(catData) ? catData : [],
      loaded: true,
    }
  } catch (error) {
    console.error('Error fetching products page data on server:', error)
    return { items: [], total: 0, maxPrice: 5000, categories: [], loaded: false }
  }
}

// Server-side generateMetadata for SEO
export async function generateMetadata({ searchParams }: PageParams): Promise<Metadata> {
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const siteUrl = await getServerSiteUrl()
  const rawPage = parseInt(resolvedSearchParams.page || '1', 10)
  const page = Number.isFinite(rawPage) && rawPage > 1 ? rawPage : 1

  const hasFacetedParams = Boolean(
    resolvedSearchParams.q ||
    resolvedSearchParams.search ||
    resolvedSearchParams.category ||
    resolvedSearchParams.brandId ||
    resolvedSearchParams.brand ||
    resolvedSearchParams.sort ||
    (resolvedSearchParams.sortBy && resolvedSearchParams.sortBy !== 'default') ||
    resolvedSearchParams.minPrice ||
    resolvedSearchParams.maxPrice
  )

  const baseTitle = isEn
    ? "All Supplements & Vitamins Shop"
    : "كل المكملات الغذائية والفيتامينات"
  const title = page > 1 ? `${baseTitle} - ${isEn ? `Page ${page}` : `صفحة ${page}`}` : baseTitle

  const description = isEn
    ? "Browse our full collection of 100% original imported health supplements, vitamins, proteins, and weight loss products in Egypt."
    : "تصفح تشكيلة متكاملة من المكملات الغذائية الأصلية 100% في مصر. بروتينات جيم، فيتامينات ومعادن، وحوارق دهون مستوردة بأفضل الأسعار مع توصيل سريع."

  const path = !hasFacetedParams && page > 1 ? '/products?page=' + page : '/products'

  return publicPageMetadata({
    title,
    description,
    path,
    isEn,
    siteUrl,
    noindex: hasFacetedParams,
  })
}

export default async function ProductsPage({ searchParams }: PageParams) {
  const resolved = await searchParams
  const isEn = resolved.lang === 'en'
  const rawPage = parseInt(resolved.page || '1', 10)
  const initialPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
  const initialCategory = (resolved.category || '').trim()
  const initialSearch = (resolved.search || resolved.q || '').trim()

  const [initial, siteUrl] = await Promise.all([
    getInitialProductsData({
      page: initialPage,
      category: initialCategory,
      search: initialSearch,
    }),
    getServerSiteUrl()
  ])

  if (initial.loaded && initialPage > 1 && !initial.items.length && !initialSearch && !initialCategory) notFound()
  const url = siteUrl + '/products' + (initialPage > 1 ? '?page=' + initialPage : '') +
    (isEn ? (initialPage > 1 ? '&lang=en' : '?lang=en') : '')
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    "name": isEn ? "All Supplements & Vitamins Shop" : "جميع المكملات الغذائية والفيتامينات | The VitaHub",
    "url": url,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": initial.total,
      "itemListElement": initial.items.map((p: any, idx: number) => ({
        "@type": "ListItem",
        "position": (initialPage - 1) * PRODUCTS_LIMIT + idx + 1,
        "name": isEn ? (p.titleEn || p.title) : p.title,
        "url": `${siteUrl}/product/${getProductUrlParam(p)}${isEn ? '?lang=en' : ''}`,
        "image": p.image ? absoluteProductImageUrl(p.image, siteUrl) : `${siteUrl}/logo-header.jpg`
      }))
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
      />
      <ProductsPageClient
        initialProducts={initial.items}
        initialTotal={initial.total}
        initialMaxPrice={initial.maxPrice}
        initialCategories={initial.categories}
        initialLoaded={initial.loaded}
        initialPage={initialPage}
        initialCategory={initialCategory}
        initialSearch={initialSearch}
      />
    </>
  )
}
