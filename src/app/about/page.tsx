import React from 'react'
import type { Metadata } from 'next'
import AboutPageClient from './AboutPageClient'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'

export const revalidate = 3600

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  const siteUrl = await getServerSiteUrl()

  const title = "عن The VitaHub"
  const description = "تعرف على قصة The VitaHub، متجر المكملات الغذائية والفيتامينات والبروتينات المستوردة والأصلية 100% في مصر. رؤيتنا، قيمنا، والتزامنا بصحتك ورشاقتك."

  return publicPageMetadata({
    isEn,
    title: isEn ? 'About our store in Egypt' : title,
    description: isEn ? 'Learn about The VitaHub, our store in Egypt, the products we offer and how to contact us.' : description,
    path: '/about',
    keywords: isEn
      ? ['The VitaHub', 'about The VitaHub', 'original supplements Egypt', 'vitamins Egypt']
      : ['The VitaHub', 'ذا فيتا هوب', 'عن ذا فيتا هوب', 'مكملات أصلية مصر'],
    siteUrl
  })
}

export default async function AboutPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const siteUrl = await getServerSiteUrl()

  const aboutSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${siteUrl}/about${suffix}#webpage`,
        "url": `${siteUrl}/about${suffix}`,
        "name": isEn ? "About our store in Egypt" : "عن The VitaHub | قصة نجاحنا وقيمنا الصحية",
        "description": isEn
          ? "Learn about The VitaHub, Egypt's trusted store for 100% original imported dietary supplements and vitamins."
          : "تعرف على The VitaHub، المتجر الرائد للمكملات الغذائية المستوردة الأصلية في مصر."
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        "name": "The VitaHub",
        "url": `${siteUrl}/`,
        "logo": {
          "@type": "ImageObject",
          "url": `${siteUrl}/logo-header.jpg`
        },
        "description": isEn
          ? "Trusted store for 100% original imported dietary supplements, vitamins, and sports nutrition in Egypt."
          : "المنصة الأولى الموثوقة لبيع المكملات الغذائية والفيتامينات والبروتينات الأصلية 100% في مصر.",
        "foundingDate": "2024",
        "knowsAbout": ["Sports Nutrition", "Vitamins", "Supplements", "Fitness", "Healthy Lifestyle"],
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+201201450111",
          "contactType": "customer service",
          "areaServed": "EG",
          "availableLanguage": ["Arabic", "English"]
        }
      }
    ]
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(aboutSchema) }}
      />
      <AboutPageClient />
    </>
  )
}
