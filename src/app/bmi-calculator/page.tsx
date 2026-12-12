import React from 'react'
import BMICalculatorClient from './BMICalculatorClient'
import type { Metadata } from 'next'
import { publicPageMetadata } from '@/lib/site-metadata'

export const revalidate = 3600

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  return publicPageMetadata({
    isEn,
    title: isEn ? 'Body mass index calculator' : 'حاسبة مؤشر كتلة الجسم الذكية BMI',
    description: isEn ? 'Enter your height and weight to calculate your body mass index (BMI).' : 'احسب مؤشر كتلة الجسم (BMI) بدقة متناهية مع حاسبتنا الذكية المدعومة بالذكاء الاصطناعي. احصل على نصائح غذائية وتوصيات مخصصة لمكملاتك الغذائية مجاناً.',
    keywords: ['حاسبة BMI', 'حساب مؤشر كتلة الجسم', 'الوزن المثالي', 'حاسبة الوزن الذكية', 'حساب كتلة الجسم مصر', 'تخسيس ورشاقة'],
    path: '/bmi-calculator',
  })
}

import { getServerSiteUrl, serializeJsonLd } from '@/lib/seo'

export default async function BMICalculatorPage({ searchParams }: PageProps) {
  const isEn = (await searchParams).lang === 'en'
  const suffix = isEn ? '?lang=en' : ''
  const siteUrl = await getServerSiteUrl()

  // Dynamic WebApplication Schema for Google Rich Snippets
  const calculatorSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": isEn ? "Body mass index calculator" : "حاسبة مؤشر كتلة الجسم الذكية BMI - The VitaHub",
    "url": `${siteUrl}/bmi-calculator${suffix}`,
    "description": "أداة ذكية لحساب مؤشر كتلة الجسم وتقديم توصيات مخصصة للرشاقة والصحة والمكملات الغذائية.",
    "applicationCategory": "HealthApplication",
    "operatingSystem": "All",
    "browserRequirements": "Requires HTML5, CSS3, JavaScript",
    "offers": {
      "@type": "Offer",
      "price": "0.00",
      "priceCurrency": "EGP"
    },
    "author": {
      "@type": "Organization",
      "name": "The VitaHub"
    }
  }

  return (
    <>
      {/* WebApplication Structured Data Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(calculatorSchema) }}
      />
      <BMICalculatorClient />
    </>
  )
}
