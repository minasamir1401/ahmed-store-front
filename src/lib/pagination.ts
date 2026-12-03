export const PAGES_PER_ROW = 10

/**
 * Splits page numbers (1..totalPages) into fixed-size rows so pagination
 * never collapses into an overcrowded single line on small screens.
 */
export function buildPageRows(totalPages: number, pagesPerRow = PAGES_PER_ROW): number[][] {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return []
  const total = Math.floor(totalPages)
  const chunkSize = Number.isFinite(pagesPerRow) && pagesPerRow >= 1 ? Math.floor(pagesPerRow) : PAGES_PER_ROW

  const rows: number[][] = []
  for (let start = 1; start <= total; start += chunkSize) {
    const end = Math.min(start + chunkSize - 1, total)
    const row: number[] = []
    for (let page = start; page <= end; page++) {
      row.push(page)
    }
    rows.push(row)
  }
  return rows
}
