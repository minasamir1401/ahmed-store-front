import { catalogApi } from '@/lib/catalog-index'
import React from 'react'
import { cache } from 'react'
import type { Metadata } from 'next'
import OffersPageClient from './OffersPageClient'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getProductUrlParam } from '@/lib/slug'

export const revalidate = 120

// Fetch offers and products on server
const getOffersData = cache(async () => {
  const baseUrl = catalogApi()
  if (!baseUrl) return { offers: [], products: [] }

  const cleanUrl = baseUrl.replace(/\/+$/, '')
  try {
    const [offersRes, productsRes] = await Promise.all([
      fetch(`${cleanUrl}/api/offers`, { next: { revalidate: 300 } }),
      fetch(`${cleanUrl}/api/products?discounted=true`, { next: { revalidate: 300 } })
    ])

    const offers = offersRes.ok ? await offersRes.json() : []
    const products = productsRes.ok ? await productsRes.json() : []

    return { offers, products }
  } catch (e) {
    console.error('Error fetching offers data on server:', e)
    return { offers: [], products: [] }
  }
})

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const title = "عروض حصرية وخصومات المكملات الغذائية"
  const description = "وفر الكثير مع عروض التوفير وخصومات حصرية على الفيتامينات، المكملات الغذائية، البروتينات، وحوارق الدهون الأصلية 100% في مصر من The VitaHub."

  return publicPageMetadata({
    isEn,
    title: isEn ? 'Supplement and vitamin offers in Egypt' : title,
    description: isEn ? 'Browse current offers on supplements and vitamins at The VitaHub Egypt and compare regular and discounted prices.' : description,
    path: '/offers',
    siteUrl,
  })
}

export default async function OffersPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const [{ offers, products }, siteUrl] = await Promise.all([getOffersData(), getServerSiteUrl()])

  const lightweightOffersProducts = Array.isArray(products)
    ? products
        .filter((p: any) => {
          const discountPercent = p.oldPrice && p.price ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0
          return (p.oldPrice && p.oldPrice > p.price) || (p.discountType && p.discountValue) || discountPercent > 0
        })
        .map((p: any) => ({
          id: p.id,
          title: p.title,
          titleEn: p.titleEn || null,
          price: p.price,
          oldPrice: p.oldPrice || null,
          image: p.image,
          images: p.images || null,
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

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${siteUrl}/offers${suffix}#webpage`,
    "name": isEn ? "Supplement and vitamin offers in Egypt" : "عروض حصرية وخصومات المكملات الغذائية | The VitaHub",
    "url": `${siteUrl}/offers${suffix}`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": lightweightOffersProducts.length,
      "itemListElement": lightweightOffersProducts.slice(0, 30).map((p: any, idx: number) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": (isEn && p.titleEn) || p.title,
        "url": `${siteUrl}/product/${getProductUrlParam(p)}${suffix}`
      }))
    }
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }}
      />
      <OffersPageClient initialOffers={offers} initialProducts={lightweightOffersProducts} />
    </>
  )
}
