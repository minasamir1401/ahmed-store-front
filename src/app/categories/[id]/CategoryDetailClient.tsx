"use client"

import React from 'react'
import Link from '@/components/LocalizedLink'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, ChevronLeft, Package } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ProductCard from '@/components/ProductCard'
import Pagination from '@/components/Pagination'
import { useLanguage } from '@/context/LanguageContext'

interface CategoryDetailClientProps {
  category: any
  canonicalSlug: string
  initialProducts: any[]
  totalProducts: number
  currentPage: number
  limit: number
  sortBy: string
}

export default function CategoryDetailClient({
  category,
  canonicalSlug,
  initialProducts,
  totalProducts,
  currentPage,
  limit,
  sortBy,
}: CategoryDetailClientProps) {
  const router = useRouter()
  const { language, dir } = useLanguage()
  const isEn = language === 'en'
  const categoryName = isEn ? (category.nameEn || category.name) : category.name
  const totalPages = Math.max(1, Math.ceil(totalProducts / limit))

  const getPageHref = (page: number) => {
    const params = new URLSearchParams()
    if (page > 1) params.set('page', String(page))
    if (sortBy && sortBy !== 'default') params.set('sortBy', sortBy)
    if (isEn) params.set('lang', 'en')
    const qs = params.toString()
    return `/categories/${canonicalSlug}${qs ? `?${qs}` : ''}`
  }

  const handleSortChange = (nextSort: string) => {
    const params = new URLSearchParams()
    if (nextSort && nextSort !== 'default') params.set('sortBy', nextSort)
    if (isEn) params.set('lang', 'en')
    const qs = params.toString()
    router.push(`/categories/${canonicalSlug}${qs ? `?${qs}` : ''}`)
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f7fbf9] py-8 pb-24 md:pb-12" dir={dir}>
        <div className="max-w-screen-xl mx-auto px-4">
          {/* Breadcrumbs */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 font-bold mb-6 flex-wrap">
            <Link href="/" className="hover:text-emerald-700 transition-colors">
              {isEn ? 'Home' : 'الرئيسية'}
            </Link>
            <ChevronLeft size={14} className={isEn ? 'rotate-180' : ''} />
            <Link href="/categories" className="hover:text-emerald-700 transition-colors">
              {isEn ? 'Categories' : 'الأقسام'}
            </Link>
            <ChevronLeft size={14} className={isEn ? 'rotate-180' : ''} />
            <span className="text-emerald-700">{categoryName}</span>
          </nav>

          {/* Category Hero */}
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e8f0ed] shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-black">
                <Package size={14} />
                <span>{isEn ? `${totalProducts} Original Products` : `${totalProducts} منتج أصلي 100%`}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                {categoryName}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {!isEn && category.seoDesc
                  ? category.seoDesc
                  : (isEn
                      ? `Shop authentic ${categoryName} supplements imported with fast delivery across Egypt at The VitaHub.`
                      : `تصفح أفضل منتجات ${categoryName} الأصلية والمستوردة في مصر مع ضمان الجودة والتوصيل السريع من The VitaHub.`)}
              </p>
            </div>

            <div className="flex items-center gap-3 self-start md:self-center">
              <label htmlFor="category-sort" className="text-xs font-bold text-slate-500 whitespace-nowrap">
                {isEn ? 'Sort by:' : 'ترتيب حسب:'}
              </label>
              <select
                id="category-sort"
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="default">{isEn ? 'Newest' : 'الأحدث'}</option>
                <option value="price-asc">{isEn ? 'Price: Low to High' : 'السعر: من الأقل للأعلى'}</option>
                <option value="price-desc">{isEn ? 'Price: High to Low' : 'السعر: من الأعلى للأقل'}</option>
              </select>
            </div>
          </section>

          {/* Products Section */}
          <section aria-labelledby="category-products-heading">
            <h2 id="category-products-heading" className="text-lg font-black text-slate-800 mb-5">
              {isEn ? `Products in ${categoryName}` : `منتجات قسم ${categoryName}`}
            </h2>

            {initialProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                  {initialProducts.map((product) => (
                    <ProductCard key={product.id} {...product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-10">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={(page) => router.push(getPageHref(page))}
                      getPageHref={getPageHref}
                      language={language}
                      dir={dir}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-3xl p-12 text-center border border-[#e8f0ed]">
                <p className="text-slate-500 font-bold mb-4">
                  {isEn ? 'No products currently in this category.' : 'لا توجد منتجات مضافة في هذا القسم حالياً.'}
                </p>
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 bg-emerald-700 text-white px-6 py-2.5 rounded-xl text-xs font-black hover:bg-emerald-800 transition-colors"
                >
                  {isEn ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                  <span>{isEn ? 'Browse All Products' : 'تصفح جميع المنتجات'}</span>
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
