import ProductPageClient from './ProductPageClient'
import type { Metadata } from 'next'
import { cache } from 'react'
import { catalogApi } from '@/lib/catalog-index'
import { absoluteProductImageUrl, productImageAlt, productCatalogImages } from '@/lib/product-images'
import { getServerSiteUrl as getSiteUrl, resolveBrandLabel, safeDecodeParam, serializeJsonLd, splitSeoKeywords } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getCategoryUrlParam, getProductIdFromParam, getProductUrlParam } from '@/lib/slug'
import { notFound, permanentRedirect } from 'next/navigation'

interface PageParams {
  params: Promise<{
    id: string
  }>
  searchParams: Promise<{
    lang?: string
  }>
}

type ProductSpec = {
  label?: string
  value?: unknown
}

type ProductData = {
  id: string
  title: string
  titleEn?: string | null
  desc?: string | null
  descEn?: string | null
  seoDesc?: string | null
  seoDescEn?: string | null
  seoTitle?: string | null
  seoTitleEn?: string | null
  seoKeywords?: string | null
  seoKeywordsEn?: string | null
  image?: string | null
  images?: string | null
  imageAlt?: string | null
  imageWidth?: number | null
  imageHeight?: number | null
  updatedAt?: string | null
  imageUpdatedAt?: string | null
  price: number
  oldPrice?: number | null
  sizes?: string | null
  sizesPrices?: string | null
  sizeOptions?: string | null
  productSpecs?: string | null
  specifications?: string | null
  categoryId?: string | null
  category?: { id?: string | null; name?: string | null; nameEn?: string | null } | null
  brand?: { id?: string | null; name?: string | null; nameEn?: string | null } | null
  faqs?: string | null
}

type JsonLd = Record<string, unknown>

// Server-side fetching with short ISR revalidation
const getProduct = cache(async (id: string): Promise<ProductData | null> => {
  if (!id) return null
  const res = await fetch(catalogApi() + '/api/products/' + encodeURIComponent(id), {
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(10000),
  })
  // Only a confirmed absence is a 404. Propagate outages as server errors so
  // crawlers can retry instead of treating an existing page as removed.
  if (res.status === 404) return null
  if (!res.ok) throw new Error('Product service returned ' + res.status)
  const data = await res.json()
  if (data?.id !== id) throw new Error('Invalid product response')
  return data
})

const getRelatedData = cache(async (id: string): Promise<{ relatedProducts: any[]; medicalTips: any[] }> => {
  const realId = id
  const targetUrl = catalogApi() + '/api/products/' + encodeURIComponent(id) + '/related'
  try {
    const res = await fetch(targetUrl, { next: { revalidate: 120 }, signal: AbortSignal.timeout(3500) })
    if (res.ok) {
      const data = await res.json()
      return {
        relatedProducts: Array.isArray(data?.relatedProducts) ? data.relatedProducts : [],
        medicalTips: Array.isArray(data?.medicalTips) ? data.medicalTips : [],
      }
    }
  } catch (e) {
    console.error(`Failed server-side fetch for related products ${realId}:`, e)
  }
  return { relatedProducts: [], medicalTips: [] }
})

const cleanSeoText = (value: string) => {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const limitSeoText = (value: string, maxLength: number) => {
  const text = cleanSeoText(value)
  if (text.length <= maxLength) return text

  const sliced = text.slice(0, maxLength).trim()
  const lastSpace = sliced.lastIndexOf(' ')
  return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}...`
}

const productSeoTitle = (product: ProductData, isEn: boolean) => {
  let title = isEn
    ? (product.seoTitleEn || product.titleEn || product.title)
    : (product.seoTitle || product.title)
  if (!title) return ''

  // Clean up any existing "| The VitaHub" or "| ذا فيتا هوب" from the title
  title = title
    .replace(/\s*\|\s*The\s*VitaHub/gi, '')
    .replace(/\s*\|\s*ذا\s*فيتا\s*هوب/g, '')
    .trim()

  const brandName = (isEn && product.brand?.nameEn) || product.brand?.name || ''
  if (brandName && !/^other$/i.test(brandName) && !(isEn ? product.seoTitleEn : product.seoTitle)) {
    const lowerTitle = title.toLowerCase()
    const lowerBrand = brandName.toLowerCase()
    if (!lowerTitle.includes(lowerBrand)) {
      title = `${title} | ${brandName}`
    }
  }

  return cleanSeoText(title)
}

const productSeoDescription = (product: ProductData, isEn: boolean) => {
  if (isEn) {
    const description = product.seoDescEn || product.descEn || `Buy ${product.titleEn || product.title} from The VitaHub Egypt with fast delivery and 100% original products.`
    return limitSeoText(description, 155)
  }
  const description = product.seoDesc || product.desc || `اشتري ${product.title} من The VitaHub مع توصيل سريع ومنتجات أصلية 100%.`
  return limitSeoText(description, 155)
}

const productSeoImages = (product: ProductData, siteUrl: string): string[] => {
  const urls = productCatalogImages(product)
    .map((src) => absoluteProductImageUrl(src, siteUrl))
    .filter(Boolean)
  return urls.length > 0 ? urls : [`${siteUrl}/logo-header.jpg`]
}

// dynamic SEO metadata generation on the server
export async function generateMetadata({ params, searchParams }: PageParams): Promise<Metadata> {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const siteUrl = await getSiteUrl()
  const realId = getProductIdFromParam(resolvedParams.id)
  const product = await getProduct(realId)
  const expectedParam = product ? getProductUrlParam(product) : resolvedParams.id
  const canonicalUrl = `${siteUrl}/product/${expectedParam}`
  
  if (!product) {
    return publicPageMetadata({
      title: isEn ? 'Product Not Found' : 'المنتج غير موجود',
      description: isEn ? 'The product you are looking for is currently unavailable.' : 'المنتج الذي تبحث عنه غير متوفر حالياً.',
      path: `/product/${resolvedParams.id}`,
      isEn,
      siteUrl,
      noindex: true,
      includeHreflang: false,
      includeCanonical: false,
    })
  }

  const seoImages = productSeoImages(product, siteUrl)
  const primaryImageUrl = seoImages[0]
  const imageAlt = productImageAlt(product, isEn ? (product.titleEn || product.title) : product.title, isEn ? 'en' : 'ar')
  const title = productSeoTitle(product, isEn)
  const description = productSeoDescription(product, isEn)
  const canonicalWithLang = isEn ? `${canonicalUrl}?lang=en` : canonicalUrl
  const brandLabel = resolveBrandLabel(product.brand, isEn)
  const keywords = splitSeoKeywords(product.seoKeywords, product.seoKeywordsEn)

  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    keywords: keywords.length > 0 ? keywords : undefined,
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: canonicalWithLang,
      languages: {
        'ar': canonicalUrl,
        'en': `${canonicalUrl}?lang=en`,
        'ar-EG': canonicalUrl,
        'en-EG': `${canonicalUrl}?lang=en`,
        'x-default': canonicalUrl
      }
    },
    openGraph: {
      title: `${title} | The VitaHub`,
      description,
      url: canonicalWithLang,
      siteName: 'The VitaHub',
      locale: isEn ? 'en_US' : 'ar_EG',
      type: 'website',
      images: seoImages.map((url, index) => {
        const isCatalogJpeg = url.includes('/api/catalog/image/')
        return {
          url,
          secureUrl: url,
          width: isCatalogJpeg ? 1024 : (product.imageWidth || 800),
          height: isCatalogJpeg ? 1024 : (product.imageHeight || 800),
          alt: index === 0 ? imageAlt : `${imageAlt} ${index + 1}`,
          type: url.toLowerCase().includes('.webp') ? 'image/webp' : 'image/jpeg',
        }
      })
    },
    other: {
      'product:price:amount': String(product.price),
      'product:price:currency': 'EGP',
      'product:availability': 'in stock',
      'product:condition': 'new',
      'product:brand': brandLabel,
      'product:retailer_item_id': product.id,
      'product:item_group_id': product.id,
      'og:price:amount': String(product.price),
      'og:price:currency': 'EGP',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | The VitaHub`,
      description,
      images: [primaryImageUrl],
    }
  }
}

export default async function ProductPage({ params, searchParams }: PageParams) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const realId = getProductIdFromParam(resolvedParams.id)
  const [product, relatedData, siteUrl] = await Promise.all([
    getProduct(realId),
    getRelatedData(realId),
    getSiteUrl(),
  ])

  if (!product) {
    notFound()
  }

  const expectedParam = getProductUrlParam(product)
  if (resolvedParams.id !== expectedParam && safeDecodeParam(resolvedParams.id) !== expectedParam) {
    const searchStr = new URLSearchParams(resolvedSearchParams).toString()
    const query = searchStr ? `?${searchStr}` : ''
    permanentRedirect(`/product/${expectedParam}${query}`)
  }

  const seoImages = productSeoImages(product, siteUrl)

  let specs: ProductSpec[] = []
  try {
    const raw = product.productSpecs ? JSON.parse(product.productSpecs) : (product.specifications ? JSON.parse(product.specifications) : null)
    if (Array.isArray(raw)) {
      specs = raw.filter(item => item && typeof item === "object")
    } else if (raw && typeof raw === 'object') {
      specs = Object.entries(raw).map(([label, value]) => ({ label, value }))
    }
  } catch {}

  const specLabel = (spec: ProductSpec) => typeof spec.label === 'string' ? spec.label.toUpperCase() : ''
  const specText = (value: unknown) => typeof value === 'string' || typeof value === 'number' ? String(value) : undefined
  const explicitSku = specText(specs.find((s) => specLabel(s).includes('SKU'))?.value)
  const rawGtin = specText(specs.find((s) => {
    const lbl = specLabel(s)
    return lbl.includes('GTIN') || lbl.includes('BARCODE') || lbl.includes('UPC') || lbl.includes('EAN') || (s.label || '').includes('باركود')
  })?.value)?.trim()
  const gtinValue = rawGtin && /^\d{8,14}$/.test(rawGtin) ? rawGtin : undefined
  const explicitMpn = specText(specs.find((s) => specLabel(s).includes('MPN') || specLabel(s).includes('MODEL') || (s.label || '').includes('موديل'))?.value)
  // Align JSON-LD sku with catalog <g:id> and Pixel content_ids so Meta Microdata matches catalog items.
  const skuValue = product.id
  const mpnValue = explicitMpn || explicitSku || product.id
  const brandLabel = resolveBrandLabel(product.brand, isEn)
  const productUrl = `${siteUrl}/product/${expectedParam}${isEn ? '?lang=en' : ''}`
  const displayTitle = isEn ? (product.titleEn || product.title) : product.title
  const displayDesc = productSeoDescription(product, isEn)

  let parsedSizes: Array<{ size?: string; price?: number | string }> = []
  try {
    const rawSizes = product.sizesPrices || product.sizeOptions || product.sizes
    if (rawSizes) {
      const parsed = typeof rawSizes === 'string' ? JSON.parse(rawSizes) : rawSizes
      if (Array.isArray(parsed)) parsedSizes = parsed.filter((s) => s && (s.size || s.price))
    }
  } catch {}

  const returnPolicySchema = {
    "@type": "MerchantReturnPolicy",
    "applicableCountry": "EG",
    "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
    "merchantReturnDays": 7,
    "returnMethod": "https://schema.org/ReturnByMail",
    "returnFees": "https://schema.org/FreeReturn"
  }

  const buildOffer = (offerPrice: number) => ({
    "@type": "Offer",
    "url": productUrl,
    "priceCurrency": "EGP",
    "price": offerPrice,
    "itemCondition": "https://schema.org/NewCondition",
    "availability": "https://schema.org/InStock",
    "seller": {
      "@type": "Organization",
      "name": "The VitaHub"
    },
    "shippingDetails": {
      "@type": "OfferShippingDetails",
      "shippingRate": {
        "@type": "MonetaryAmount",
        "value": offerPrice >= 2000 ? 0 : 60,
        "currency": "EGP"
      },
      "shippingDestination": {
        "@type": "DefinedRegion",
        "addressCountry": "EG"
      },
      "deliveryTime": {
        "@type": "ShippingDeliveryTime",
        "handlingTime": {
          "@type": "QuantitativeValue",
          "minValue": 1,
          "maxValue": 2,
          "unitCode": "DAY"
        },
        "transitTime": {
          "@type": "QuantitativeValue",
          "minValue": 1,
          "maxValue": 4,
          "unitCode": "DAY"
        }
      }
    },
    "hasMerchantReturnPolicy": returnPolicySchema
  })

  const structuredData: JsonLd = parsedSizes.length > 1
    ? {
        "@context": "https://schema.org/",
        "@type": "ProductGroup",
        "name": displayTitle,
        "image": seoImages,
        "description": displayDesc,
        "url": productUrl,
        "productGroupID": product.id,
        "variesBy": ["https://schema.org/size"],
        "brand": {
          "@type": "Brand",
          "name": brandLabel
        },
        "hasVariant": parsedSizes.map((variant, idx) => {
          const variantPrice = Number(variant.price) > 0 ? Number(variant.price) : product.price
          const sizeLabel = String(variant.size || `${idx + 1}`).trim()
          return {
            "@type": "Product",
            "name": `${displayTitle} (${sizeLabel})`,
            "url": productUrl,
            "image": seoImages,
            "description": displayDesc,
            "sku": idx === 0 ? skuValue : `${skuValue}-${idx + 1}`,
            "mpn": mpnValue,
            ...(gtinValue ? { "gtin": gtinValue } : {}),
            "size": sizeLabel,
            "brand": {
              "@type": "Brand",
              "name": brandLabel
            },
            "offers": buildOffer(variantPrice)
          }
        })
      }
    : {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": displayTitle,
        "url": productUrl,
        "image": seoImages,
        "alternateName": productImageAlt(product, displayTitle, isEn ? 'en' : 'ar'),
        "description": displayDesc,
        "sku": skuValue,
        "mpn": mpnValue,
        ...(gtinValue ? { "gtin": gtinValue } : {}),
        "brand": {
          "@type": "Brand",
          "name": brandLabel
        },
        "offers": buildOffer(product.price)
      }

  const catName = isEn ? (product.category?.nameEn || product.category?.name || "Supplements") : (product.category?.name || "المكملات الغذائية")
  const catUrl = product.categoryId
    ? `${siteUrl}/categories/${getCategoryUrlParam({ id: product.categoryId, name: product.category?.name, nameEn: product.category?.nameEn })}${isEn ? '?lang=en' : ''}`
    : `${siteUrl}/categories${isEn ? '?lang=en' : ''}`

  const breadcrumbData: JsonLd = {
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
        "name": isEn ? "Products" : "المنتجات",
        "item": `${siteUrl}/products${isEn ? '?lang=en' : ''}`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": catName,
        "item": catUrl
      },
      {
        "@type": "ListItem",
        "position": 4,
        "name": displayTitle,
        "item": productUrl
      }
    ]
  }

  let faqSchema: JsonLd | null = null
  if (product.faqs) {
    try {
      const parsedFaqs = typeof product.faqs === 'string' ? JSON.parse(product.faqs) : product.faqs
      if (Array.isArray(parsedFaqs)) {
        const questions = parsedFaqs.map(faq => ({
          name: (isEn ? faq?.question_en : faq?.question_ar) || faq?.question,
          answer: (isEn ? faq?.answer_en : faq?.answer_ar) || faq?.answer,
        })).filter(q => typeof q.name === 'string' && q.name.trim() && typeof q.answer === 'string' && q.answer.trim())
        if (questions.length) faqSchema = {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": questions.slice(0, 5).map(q => ({
            "@type": "Question",
            "name": q.name,
            "acceptedAnswer": { "@type": "Answer", "text": q.answer }
          }))
        }
      }
    } catch {}
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbData) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }}
        />
      )}
      <ProductPageClient
        params={resolvedParams}
        initialProduct={product}
        initialRelatedProducts={relatedData.relatedProducts}
        initialMedicalTips={relatedData.medicalTips}
      />
    </>
  )
}
