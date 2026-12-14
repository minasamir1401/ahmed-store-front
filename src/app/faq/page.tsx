import React from 'react'
import type { Metadata } from 'next'
import FAQPageClient from './FAQPageClient'
import { publicPageMetadata } from '@/lib/site-metadata'

export const revalidate = 3600

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  return publicPageMetadata({
    isEn,
    title: isEn ? 'Frequently asked questions' : 'الأسئلة الشائعة',
    description: isEn ? 'Find answers about ordering, payment, shipping and returns at The VitaHub Egypt.' : 'إجابات على الأسئلة الشائعة حول الفيتامينات الأصلية، طرق الشحن والتوصيل، سياسة الإرجاع، وأصالة المكملات الغذائية في متجر The VitaHub.',
    path: '/faq',
    keywords: isEn
      ? ['supplements FAQ', 'authentic vitamins Egypt', 'The VitaHub shipping', 'The VitaHub FAQ']
      : ['أسئلة المكملات الغذائية', 'أصالة الفيتامينات', 'شحن مكملات مصر', 'The VitaHub FAQ'],
  })
}

export default function FAQPage() {
  return <FAQPageClient />
}
