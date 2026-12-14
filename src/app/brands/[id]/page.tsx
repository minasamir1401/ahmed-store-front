import { catalogApi } from '@/lib/catalog-index'
import BrandDetailPageClient from './BrandDetailPageClient'
import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound, permanentRedirect } from 'next/navigation'
import { getServerSiteUrl, safeDecodeParam, serializeJsonLd, splitSeoKeywords } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { absoluteProductImageUrl, parseImageList } from '@/lib/product-images'
import { getBrandUrlParam, getProductUrlParam } from '@/lib/slug'

interface PageParams {
  params: Promise<{
    id: string
  }>
  searchParams: Promise<{
    lang?: string
  }>
}

// Fetch brand details and related products server-side
const getBrandData = cache(async (brandId: string) => {
  const baseUrl = catalogApi()
  if (!baseUrl) return { brand: null, products: [] }

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  const brandRes = await fetch(`${cleanUrl}/api/brands/${encodeURIComponent(brandId)}?page=1&limit=100`, { next: { revalidate: 3600 } })
  if (brandRes.status === 404) return { brand: null, products: [] }
  if (!brandRes.ok) throw new Error("Brand service returned " + brandRes.status)
  const brandData = await brandRes.json()
  const { products = [], ...brand } = brandData
  return { brand, products }
})

// Dynamic brand page SEO generation on the server
export async function generateMetadata({ params, searchParams }: PageParams): Promise<Metadata> {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const { brand } = await getBrandData(resolvedParams.id)

  if (!brand) {
    return publicPageMetadata({
      title: isEn ? 'Brand Not Found' : 'الماركة غير موجودة',
      description: isEn ? 'The brand you are looking for is currently unavailable.' : 'الماركة التي تبحث عنها غير متوفرة حالياً.',
      path: `/brands/${resolvedParams.id}`,
      isEn,
      siteUrl,
      noindex: true,
      includeHreflang: false,
      includeCanonical: false,
    })
  }

  const canonicalSlug = getBrandUrlParam(brand)
  const brandName = isEn ? (brand.nameEn || brand.name) : brand.name
  const rawBrandImage = parseImageList(brand.image)[0]
  const brandImage = rawBrandImage ? absoluteProductImageUrl(rawBrandImage, siteUrl) : '/logo-header.jpg'

  const title = (!isEn && brand.seoTitle)
    ? brand.seoTitle
    : (isEn
        ? `Original ${brandName} Supplements & Vitamins`
        : `مكملات وفيتامينات ${brandName} الأصلية`)

  const description = (!isEn && brand.seoDesc)
    ? brand.seoDesc
    : (isEn
        ? `Shop 100% original ${brandName} supplements and vitamins in Egypt at The VitaHub with fast delivery.`
        : `تسوق جميع منتجات ${brandName} الأصلية 100% في مصر من ذا فيتا هوب مع توصيل سريع لجميع المحافظات.`)

  const parsedKeywords = splitSeoKeywords(brand.seoKeywords)
  const keywords = parsedKeywords.length > 0
    ? parsedKeywords
    : (isEn
        ? [brandName, `${brandName} Egypt`, `${brandName} supplements`, 'original vitamins', 'The VitaHub']
        : [brandName, `${brandName} مصر`, `مكملات ${brandName}`, 'فيتامينات أصلية', 'The VitaHub'])

  return publicPageMetadata({
    title,
    description,
    path: `/brands/${canonicalSlug}`,
    keywords,
    image: brandImage,
    isEn,
    siteUrl,
  })
}

export default async function BrandDetailPage({ params, searchParams }: PageParams) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const { brand, products } = await getBrandData(resolvedParams.id)
  if (!brand) {
    notFound()
  }

  const canonicalSlug = getBrandUrlParam(brand)
  if (resolvedParams.id !== canonicalSlug && safeDecodeParam(resolvedParams.id) !== canonicalSlug) {
    permanentRedirect(`/brands/${canonicalSlug}${isEn ? '?lang=en' : ''}`)
  }

  const siteUrl = await getServerSiteUrl()
  const brandName = isEn ? (brand.nameEn || brand.name) : brand.name

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}/brands/${canonicalSlug}/#collection`,
    "name": isEn ? `Original ${brandName} Supplements & Vitamins` : `مكملات وفيتامينات ${brandName} الأصلية`,
    "url": `${siteUrl}/brands/${canonicalSlug}${isEn ? '?lang=en' : ''}`,
    "description": isEn
      ? `Collection of ${brandName} supplements and vitamins available in Egypt at The VitaHub.`
      : `مجموعة منتجات ${brandName} المتاحة للشراء في مصر عبر متجر The VitaHub.`,
    "about": {
      "@type": "Brand",
      "name": brandName,
      "image": brand.image ? absoluteProductImageUrl(brand.image, siteUrl) : `${siteUrl}/logo-header.jpg`
    },
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": products.length,
      "itemListElement": products.map((prod: any, index: number) => ({
        "@type": "ListItem",
        "position": index + 1,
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
        "name": isEn ? "Brands" : "الماركات",
        "item": `${siteUrl}/brands${isEn ? '?lang=en' : ''}`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": brandName,
        "item": `${siteUrl}/brands/${canonicalSlug}${isEn ? '?lang=en' : ''}`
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
      <BrandDetailPageClient params={{ id: brand.id }} initialBrand={brand} initialProducts={products} />
    </>
  )
}
