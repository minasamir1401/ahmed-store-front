"use client"

import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buildPageRows, PAGES_PER_ROW } from '@/lib/pagination'

interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  getPageHref?: (page: number) => string
  language: string
  dir: 'rtl' | 'ltr' | string
  pagesPerRow?: number
}

/**
 * Responsive RTL/LTR pagination that groups page numbers into rows of 10
 * and isolates Previous/Next controls so buttons never squish on mobile.
 */
export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  getPageHref,
  language,
  dir,
  pagesPerRow = PAGES_PER_ROW,
}: PaginationProps) {
  const pageRows = React.useMemo(
    () => buildPageRows(totalPages, pagesPerRow),
    [totalPages, pagesPerRow]
  )

  if (pageRows.length === 0) return null

  const isAr = language === 'ar'
  const isRtl = dir === 'rtl'
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages)

  return (
    <nav
      aria-label={isAr ? 'التنقل بين صفحات المنتجات' : 'Products pagination'}
      dir={dir}
      className="mt-10 sm:mt-12 flex flex-col items-center gap-3 w-full"
    >
      <div className="flex flex-col items-center gap-1.5 sm:gap-2 w-full">
        {pageRows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="flex items-center justify-center gap-1 sm:gap-2 w-full"
          >
            {row.map((pageNumber) => {
              const isCurrent = pageNumber === safeCurrentPage
              const itemClass = `w-[calc((100%_-_2.25rem)/10)] max-w-9 sm:w-9 h-9 rounded-xl text-[11px] sm:text-xs font-bold tabular-nums transition-all cursor-pointer flex items-center justify-center shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                isCurrent
                  ? 'bg-primary text-white shadow-md shadow-emerald-700/10'
                  : 'bg-white border border-[#e8f0ed] text-gray-600 hover:bg-[#f7fbf9] hover:border-primary/30'
              }`

              if (getPageHref) {
                return (
                  <a
                    key={pageNumber}
                    href={getPageHref(pageNumber)}
                    onClick={(e) => {
                      e.preventDefault()
                      onPageChange(pageNumber)
                    }}
                    aria-label={isAr ? `الصفحة ${pageNumber}` : `Page ${pageNumber}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={itemClass}
                  >
                    {pageNumber}
                  </a>
                )
              }

              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => onPageChange(pageNumber)}
                  aria-label={isAr ? `الصفحة ${pageNumber}` : `Page ${pageNumber}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={itemClass}
                >
                  {pageNumber}
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between sm:justify-center gap-3 w-full max-w-md sm:max-w-none pt-1">
        {getPageHref && safeCurrentPage > 1 ? (
          <a
            href={getPageHref(safeCurrentPage - 1)}
            onClick={(e) => {
              e.preventDefault()
              onPageChange(safeCurrentPage - 1)
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 h-10 rounded-xl text-xs font-bold bg-white border border-[#e8f0ed] text-gray-600 hover:bg-[#f7fbf9] hover:border-primary/30 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {isRtl ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            <span>{isAr ? 'السابق' : 'Previous'}</span>
          </a>
        ) : (
          <button
            type="button"
            disabled={safeCurrentPage <= 1}
            onClick={() => onPageChange(Math.max(safeCurrentPage - 1, 1))}
            className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 h-10 rounded-xl text-xs font-bold bg-white border border-[#e8f0ed] text-gray-600 hover:bg-[#f7fbf9] hover:border-primary/30 disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-[#e8f0ed] disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {isRtl ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            <span>{isAr ? 'السابق' : 'Previous'}</span>
          </button>
        )}

        <span
          aria-live="polite"
          className="text-xs font-bold text-gray-500 tabular-nums px-2 text-center"
        >
          {isAr
            ? `صفحة ${safeCurrentPage} من ${totalPages}`
            : `Page ${safeCurrentPage} of ${totalPages}`}
        </span>

        {getPageHref && safeCurrentPage < totalPages ? (
          <a
            href={getPageHref(safeCurrentPage + 1)}
            onClick={(e) => {
              e.preventDefault()
              onPageChange(safeCurrentPage + 1)
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 h-10 rounded-xl text-xs font-bold bg-white border border-[#e8f0ed] text-gray-600 hover:bg-[#f7fbf9] hover:border-primary/30 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <span>{isAr ? 'التالي' : 'Next'}</span>
            {isRtl ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </a>
        ) : (
          <button
            type="button"
            disabled={safeCurrentPage >= totalPages}
            onClick={() => onPageChange(Math.min(safeCurrentPage + 1, totalPages))}
            className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 h-10 rounded-xl text-xs font-bold bg-white border border-[#e8f0ed] text-gray-600 hover:bg-[#f7fbf9] hover:border-primary/30 disabled:opacity-40 disabled:hover:bg-white disabled:hover:border-[#e8f0ed] disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <span>{isAr ? 'التالي' : 'Next'}</span>
            {isRtl ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </button>
        )}
      </div>
    </nav>
  )
}
