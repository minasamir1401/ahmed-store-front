import { unstable_cache } from 'next/cache'
import { cache } from 'react'

export type CatalogEntry = {
  id: string
  title?: string | null
  titleEn?: string | null
  image?: string | null
  images?: string | null
  updatedAt?: string | null
  createdAt?: string | null
  imageUpdatedAt?: string | null
  categoryId?: string | null
  brandId?: string | null
}

export const catalogApi = () =>
  (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'https://api.the-vitahub.com').replace(/\/+$/, '')

// Cache a complete snapshot. A failed page or products moving between pages
// must never silently remove URLs from the directory and the sitemap.
export async function loadCatalog(base: string): Promise<CatalogEntry[]> {
  async function readPage(page: number) {
    const response = await fetch(`${base}/api/products?page=${page}&limit=100`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) throw new Error(`Catalog page ${page} returned ${response.status}`)
    const data = await response.json()
    if (!Array.isArray(data.items) || !Number.isSafeInteger(data.total) || data.total < 0) {
      throw new Error('Invalid catalog page')
    }
    return data as { items: CatalogEntry[]; total: number; limit?: number }
  }

  const first = await readPage(1)
  const products = [...first.items]
  const limit = first.limit || first.items.length || 100
  const pages = Math.ceil(first.total / limit)
  for (let page = 2; page <= pages; page += 4) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(4, pages - page + 1) }, (_, i) => readPage(page + i))
    )
    for (const next of batch) {
      if (next.total !== first.total) throw new Error('Catalog changed while loading')
      products.push(...next.items)
    }
  }
  if (products.some(p => !p.id) || products.length !== first.total ||
      new Set(products.map(p => p.id)).size !== first.total) {
    throw new Error('Incomplete catalog snapshot')
  }
  return products
}

const snapshot = unstable_cache(loadCatalog, ['public-catalog-v1'], { revalidate: 300 })
export const getCatalog = cache(() => snapshot(catalogApi()))
