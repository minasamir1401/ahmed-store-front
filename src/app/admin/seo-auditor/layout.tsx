import type { ReactNode } from 'react'
import { privatePageMetadata } from '@/lib/site-metadata'

export const metadata = privatePageMetadata(
  'فاحص ومحسن SEO المنتجات عبر Google والمصادر المفتوحة',
  '/admin/seo-auditor'
)

export default function SeoAuditorLayout({ children }: { children: ReactNode }) {
  return children
}
