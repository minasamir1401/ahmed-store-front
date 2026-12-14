import { catalogApi } from '@/lib/catalog-index'
import React from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ArticleDetailClient from './ArticleDetailClient'
import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { absoluteProductImageUrl } from '@/lib/product-images'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'

interface PageParams {
  params: Promise<{
    id: string
  }>
  searchParams: Promise<{
    lang?: string
  }>
}

// Fetch tip on server-side
const getTip = cache(async (id: string) => {
  const BACKEND_API = catalogApi()
  if (!BACKEND_API) return null

  const res = await fetch(`${BACKEND_API.replace(/\/+$/, '')}/api/medical-tips/${id}`, { next: { revalidate: 300 } })
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return null

  const tip = await res.json()
  if (!tip || tip.error) return null
  return tip
})

// Dynamic SEO metadata generation
export async function generateMetadata({ params, searchParams }: PageParams): Promise<Metadata> {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const siteUrl = await getServerSiteUrl()

  try {
    const tip = await getTip(resolvedParams.id)

    if (!tip) {
      return publicPageMetadata({
        title: isEn ? 'Article Not Found' : 'المقال غير موجود',
        description: isEn ? 'The article you are looking for is currently unavailable.' : 'المقال الذي تبحث عنه غير متوفر حالياً.',
        path: `/health-tips/${resolvedParams.id}`,
        isEn,
        siteUrl,
        noindex: true,
        includeHreflang: false,
        includeCanonical: false,
      })
    }

    const tipImage = tip.image ? absoluteProductImageUrl(tip.image, siteUrl) : '/logo-header.jpg'
    const title = isEn ? (tip.titleEn || tip.title) : tip.title
    const content = isEn ? (tip.contentEn || tip.content) : tip.content
    const excerpt = content ? content.substring(0, 155).trim() : title

    return {
      ...publicPageMetadata({
        title,
        description: excerpt,
        path: `/health-tips/${resolvedParams.id}`,
        image: tipImage,
        isEn,
        siteUrl,
      }),
      openGraph: {
        title: `${title} | The VitaHub`,
        description: excerpt,
        url: `${siteUrl}/health-tips/${resolvedParams.id}${isEn ? '?lang=en' : ''}`,
        type: 'article',
        locale: isEn ? 'en_US' : 'ar_EG',
        siteName: 'The VitaHub',
        images: [
          {
            url: tipImage.startsWith('http') ? tipImage : `${siteUrl}${tipImage}`,
            width: 800,
            height: 450,
            alt: title,
          }
        ]
      }
    }
  } catch (err) {
    return publicPageMetadata({
      title: isEn ? 'Article Not Found' : 'المقال غير موجود',
      description: isEn ? 'The article you are looking for is currently unavailable.' : 'المقال الذي تبحث عنه غير متوفر حالياً.',
      path: `/health-tips/${resolvedParams.id}`,
      isEn,
      siteUrl,
      noindex: true,
      includeHreflang: false,
      includeCanonical: false,
    })
  }
}

export default async function ArticleDetailPage({ params, searchParams }: PageParams) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const isEn = resolvedSearchParams.lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const tip = await getTip(resolvedParams.id)
  if (!tip) {
    notFound()
  }

  const post = {
    id: tip.id,
    title: tip.title,
    titleEn: tip.titleEn,
    image: tip.image || '/logo-header.jpg',
    excerpt: tip.content ? tip.content.substring(0, 120) + '...' : '',
    content: tip.content || '',
    contentEn: tip.contentEn || '',
    rawDate: tip.createdAt
  }

  const title = isEn ? (tip.titleEn || tip.title) : tip.title
  const content = isEn ? (tip.contentEn || tip.content) : tip.content
  const tipImage = tip.image ? absoluteProductImageUrl(tip.image, siteUrl) : `${siteUrl}/logo-header.jpg`

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${siteUrl}/health-tips/${tip.id}${isEn ? '?lang=en' : ''}`
    },
    "headline": title,
    "description": content ? content.substring(0, 155).trim() : title,
    "image": tipImage,
    "author": {
      "@type": "Organization",
      "name": "The VitaHub Team",
      "url": siteUrl
    },
    "publisher": {
      "@type": "Organization",
      "name": "The VitaHub",
      "logo": {
        "@type": "ImageObject",
        "url": `${siteUrl}/logo-header.jpg`
      }
    },
    "datePublished": tip.createdAt,
    "dateModified": tip.updatedAt || tip.createdAt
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
        "name": isEn ? "Health Tips" : "النصائح الصحية",
        "item": `${siteUrl}/health-tips${isEn ? '?lang=en' : ''}`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": title,
        "item": `${siteUrl}/health-tips/${tip.id}${isEn ? '?lang=en' : ''}`
      }
    ]
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      <Header />
      <ArticleDetailClient post={post} params={resolvedParams} />
      <Footer />
    </>
  )
}
