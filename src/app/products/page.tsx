import React from 'react'
import type { Metadata } from 'next'
import ProductsPageClient from './ProductsPageClient'
import { getServerSiteUrl } from '@/lib/seo'

interface PageParams {
  searchParams: Promise<{ lang?: string; q?: string; search?: string; category?: string; page?: string }>
}

const PRODUCTS_LIMIT = 24

async function getInitialProductsData(params: { page: number; category: string; search: string }) {
  const baseUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL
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

  const title = isEn
    ? "All Supplements & Vitamins Shop | The VitaHub Egypt"
    : "كل المكملات الغذائية والفيتامينات | متجر The VitaHub"

  const description = isEn
    ? "Browse our full collection of 100% original imported health supplements, vitamins, proteins, and weight loss products in Egypt."
    : "تصفح تشكيلة متكاملة من المكملات الغذائية الأصلية 100% في مصر. بروتينات جيم، فيتامينات ومعادن، وحوارق دهون مستوردة بأفضل الأسعار مع توصيل سريع."

  return {
    title,
    description,
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: `${siteUrl}/products`,
      languages: {
        'ar': `${siteUrl}/products`,
        'en': `${siteUrl}/products?lang=en`,
        'ar-EG': `${siteUrl}/products`,
        'en-EG': `${siteUrl}/products?lang=en`,
        'x-default': `${siteUrl}/products`,
      }
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/products`,
      siteName: 'The VitaHub',
      locale: isEn ? 'en_US' : 'ar_EG',
      type: 'website',
      images: [
        {
          url: `${siteUrl}/logo-header.jpg`,
          width: 800,
          height: 600,
          alt: 'The VitaHub Products Shop',
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${siteUrl}/logo-header.jpg`],
    }
  }
}

export default async function ProductsPage({ searchParams }: PageParams) {
  const resolved = await searchParams
  const rawPage = parseInt(resolved.page || '1', 10)
  const initialPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
  const initialCategory = (resolved.category || '').trim()
  const initialSearch = (resolved.search || resolved.q || '').trim()

  const initial = await getInitialProductsData({
    page: initialPage,
    category: initialCategory,
    search: initialSearch,
  })

  return (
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
  )
}
