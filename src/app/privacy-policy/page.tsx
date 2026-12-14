import React from 'react'
import type { Metadata } from 'next'
import PrivacyPolicyClient from './PrivacyPolicyClient'
import { publicPageMetadata } from '@/lib/site-metadata'

export const revalidate = 3600

type PageProps = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const isEn = (await searchParams).lang === 'en'
  return publicPageMetadata({
    isEn,
    title: isEn ? 'Privacy policy' : 'سياسة الخصوصية وحماية البيانات',
    description: isEn ? 'Learn how The VitaHub collects, uses and protects customer information when you shop online.' : 'تعرف على سياسة الخصوصية وحماية بيانات العملاء في متجر The VitaHub للمكملات الغذائية والفيتامينات الأصلية في مصر.',
    path: '/privacy-policy',
    keywords: isEn
      ? ['privacy policy', 'data protection', 'The VitaHub privacy policy']
      : ['سياسة الخصوصية', 'حماية البيانات', 'The VitaHub privacy policy'],
  })
}

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyClient />
}
