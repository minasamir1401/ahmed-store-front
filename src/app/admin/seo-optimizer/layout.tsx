import type { ReactNode } from 'react'
import { privatePageMetadata } from '@/lib/site-metadata'

export const metadata = privatePageMetadata(
  'فاحص ومحسن SEO المنتجات والبيانات العلمية',
  '/admin/seo-optimizer'
)

export default function SeoOptimizerLayout({ children }: { children: ReactNode }) {
  return children
}
