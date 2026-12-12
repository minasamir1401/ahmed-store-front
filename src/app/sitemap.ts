import type { MetadataRoute } from 'next'
import { catalogApi, getCatalog } from '@/lib/catalog-index'
import { getServerSiteUrl } from '@/lib/seo'
import { absoluteProductImageUrl, productCatalogImages } from '@/lib/product-images'
import { getBrandUrlParam, getCategoryUrlParam, getProductUrlParam } from '@/lib/slug'

// Generate at request time so an unavailable API during a build cannot freeze
// a static-only sitemap into the deployment. The complete catalog is cached.
export const dynamic = 'force-dynamic'

type Entity = {
  id: string
  name?: string | null
  nameEn?: string | null
  updatedAt?: string | null
  createdAt?: string | null
}

async function getEntities(resource: string): Promise<Entity[]> {
  try {
    const response = await fetch(`${catalogApi()}/api/${resource}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const items = await response.json()
    if (Array.isArray(items)) return items
  } catch (error) {
    console.error(`Sitemap: failed to load ${resource}`, error)
  }
  // Ancillary data must not prevent discovery of the products.
  return []
}

// The installed Next metadata serializer inserts URL strings directly into XML.
const xmlUrl = (url: string) => new URL(url).href.replaceAll('&', '&amp;')

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [siteUrl, products, categories, brands, articles] = await Promise.all([
    getServerSiteUrl(), getCatalog(), getEntities('categories'), getEntities('brands'), getEntities('medical-tips'),
  ])
  const entries: MetadataRoute.Sitemap = []
  function add(path: string, entity?: Entity, image?: string, bilingual = true) {
    const url = xmlUrl(siteUrl + path)
    const en = xmlUrl(siteUrl + path + (path.includes('?') ? '&' : '?') + 'lang=en')
    const modified = entity?.updatedAt || entity?.createdAt
    const common = {
      ...(modified && Number.isFinite(Date.parse(modified)) ? { lastModified: new Date(modified) } : {}),
      ...(image ? { images: [xmlUrl(image)] } : {}),
      ...(bilingual ? { alternates: { languages: {
        ar: url, en, 'ar-EG': url, 'en-EG': en, 'x-default': url,
      } } } : {}),
    }
    entries.push({ url, ...common })
    if (bilingual) entries.push({ url: en, ...common })
  }

  for (const path of ['/', '/products', '/product-directory', '/categories', '/brands', '/offers', '/health-tips', '/bmi-calculator', '/faq', '/about', '/privacy-policy']) add(path)
  for (const path of ['/shipping', '/returns']) add(path, undefined, undefined, false)
  for (let page = 2; page <= Math.ceil(products.length / 24); page++) add(`/products?page=${page}`)

  const categoryCounts = new Map<string, number>()
  const brandIds = new Set<string>()
  for (const product of products) {
    if (product.categoryId) categoryCounts.set(product.categoryId, (categoryCounts.get(product.categoryId) || 0) + 1)
    if (product.brandId) brandIds.add(product.brandId)
    const image = absoluteProductImageUrl(productCatalogImages(product)[0], siteUrl)
    add(`/product/${getProductUrlParam(product)}`, product, image)
  }
  for (const category of categories) {
    const count = categoryCounts.get(category.id) || 0
    if (!count) continue
    const path = `/categories/${getCategoryUrlParam(category)}`
    add(path)
    for (let page = 2; page <= Math.ceil(count / 24); page++) add(`${path}?page=${page}`)
  }
  for (const brand of brands) {
    if (brandIds.has(brand.id)) add(`/brands/${getBrandUrlParam(brand)}`)
  }
  for (const article of articles) add(`/health-tips/${article.id}`, article)
  return entries
}
