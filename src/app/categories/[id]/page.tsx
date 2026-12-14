import { catalogApi } from '@/lib/catalog-index'
import React, { cache } from 'react'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import CategoryDetailClient from './CategoryDetailClient'
import { getServerSiteUrl, safeDecodeParam, serializeJsonLd, splitSeoKeywords } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { absoluteProductImageUrl, parseImageList } from '@/lib/product-images'
import { getCategoryUrlParam, getProductUrlParam } from '@/lib/slug'

interface PageParams {
  params: Promise<{ id: string }>
  searchParams: Promise<{ lang?: string; page?: string; sortBy?: string; minPrice?: string; maxPrice?: string }>
}

const getCategoryData = cache(async (categoryId: string, page: number, sortBy: string) => {
  const baseUrl = catalogApi()
  if (!baseUrl) return { category: null, products: [], totalProducts: 0, page: 1, limit: 24 }

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  const res = await fetch(
    `${cleanUrl}/api/categories/${encodeURIComponent(categoryId)}?page=${page}&limit=24&sortBy=${encodeURIComponent(sortBy)}`,
    { next: { revalidate: 300 } }
  )
  if (res.status === 404) return { category: null, products: [], totalProducts: 0, page: 1, limit: 24 }
  if (!res.ok) throw new Error("Category service returned " + res.status)
  const data = await res.json()
  const { products = [], totalProducts = 0, limit = 24, ...category } = data
  return { category, products, totalProducts, page, limit }
})

export async function generateMetadata({ params, searchParams }: PageParams): Promise<Metadata> {
  const [{ id }, sp, siteUrl] = await Promise.all([params, searchParams, getServerSiteUrl()])
  const isEn = sp.lang === 'en'
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1)
  const sortBy = (sp.sortBy || 'default').trim()
  const hasFilters = Boolean(
    (sortBy && sortBy !== 'default') || sp.minPrice || sp.maxPrice
  )

  const { category } = await getCategoryData(id, page, sortBy)
  if (!category) {
    return publicPageMetadata({
      title: isEn ? 'Category Not Found' : 'القسم غير موجود',
      description: isEn ? 'The requested category is currently unavailable.' : 'القسم الذي تبحث عنه غير متوفر حالياً.',
      path: `/categories/${id}`,
      isEn,
      siteUrl,
      noindex: true,
      includeHreflang: false,
      includeCanonical: false,
    })
  }

  const canonicalSlug = getCategoryUrlParam(category)
  const categoryName = isEn ? (category.nameEn || category.name) : category.name
  const rawCatImage = parseImageList(category.image)[0]
  const catImage = rawCatImage ? absoluteProductImageUrl(rawCatImage, siteUrl) : '/logo-header.jpg'

  const baseTitle = (!isEn && category.seoTitle)
    ? category.seoTitle
    : (isEn
        ? `Original ${categoryName} Supplements in Egypt`
        : `${categoryName} الأصلية 100% في مصر بأفضل سعر`)
  const title = page > 1 ? `${baseTitle} - ${isEn ? `Page ${page}` : `صفحة ${page}`}` : baseTitle

  const description = (!isEn && category.seoDesc)
    ? category.seoDesc
    : (isEn
        ? `Shop 100% authentic imported ${categoryName} supplements and vitamins at The VitaHub Egypt with fast delivery.`
        : `تسوق منتجات ${categoryName} الأصلية 100% والمستوردة بأفضل الأسعار في مصر من The VitaHub مع شحن سريع لجميع المحافظات.`)

  const parsedKeywords = splitSeoKeywords(category.seoKeywords)
  const keywords = parsedKeywords.length > 0
    ? parsedKeywords
    : (isEn
        ? [categoryName, `${categoryName} supplements`, 'original vitamins Egypt', 'The VitaHub']
        : [categoryName, `مكملات ${categoryName}`, 'فيتامينات أصلية', 'The VitaHub'])

  const path = '/categories/' + canonicalSlug + (!hasFilters && page > 1 ? '?page=' + page : '')

  return publicPageMetadata({
    title,
    description,
    path,
    keywords,
    image: catImage,
    isEn,
    siteUrl,
    noindex: hasFilters,
  })
}

export default async function CategoryDetailPage({ params, searchParams }: PageParams) {
  const [{ id }, sp, siteUrl] = await Promise.all([params, searchParams, getServerSiteUrl()])
  const isEn = sp.lang === 'en'
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1)
  const sortBy = (sp.sortBy || 'default').trim()

  const { category, products, totalProducts, limit } = await getCategoryData(id, page, sortBy)
  if (!category) {
    notFound()
  }

  const canonicalSlug = getCategoryUrlParam(category)
  if (id !== canonicalSlug && safeDecodeParam(id) !== canonicalSlug) {
    const query = new URLSearchParams()
    if (page > 1) query.set('page', String(page))
    if (isEn) query.set('lang', 'en')
    const qs = query.toString()
    permanentRedirect(`/categories/${canonicalSlug}${qs ? `?${qs}` : ''}`)
  }

  const categoryName = isEn ? (category.nameEn || category.name) : category.name

  if (page > 1 && !products.length) notFound()
  const url = siteUrl + '/categories/' + canonicalSlug + (page > 1 ? '?page=' + page : '') +
    (isEn ? (page > 1 ? '&lang=en' : '?lang=en') : '')
  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    "name": isEn ? `${categoryName} Supplements` : `منتجات ${categoryName}`,
    "url": url,
    "description": (!isEn && category.seoDesc)
      ? category.seoDesc
      : (isEn
          ? `Original ${categoryName} supplements at The VitaHub Egypt.`
          : `تشكيلة ${categoryName} الأصلية في متجر The VitaHub مصر.`),
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": totalProducts,
      "itemListElement": products.map((prod: any, index: number) => ({
        "@type": "ListItem",
        "position": (page - 1) * limit + index + 1,
        "url": `${siteUrl}/product/${getProductUrlParam(prod)}${isEn ? '?lang=en' : ''}`,
        "name": isEn ? (prod.titleEn || prod.title) : prod.title,
        "image": prod.image ? absoluteProductImageUrl(prod.image, siteUrl) : `${siteUrl}/logo-header.jpg`
      }))
    }
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": isEn ? "Home" : "الرئيسية",
        "item": `${siteUrl}/${isEn ? '?lang=en' : ''}`
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": isEn ? "Categories" : "الأقسام",
        "item": `${siteUrl}/categories${isEn ? '?lang=en' : ''}`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": categoryName,
        "item": `${siteUrl}/categories/${canonicalSlug}${isEn ? '?lang=en' : ''}`
      }
    ]
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <CategoryDetailClient
        category={category}
        canonicalSlug={canonicalSlug}
        initialProducts={products}
        totalProducts={totalProducts}
        currentPage={page}
        limit={limit}
        sortBy={sortBy}
      />
    </>
  )
}
