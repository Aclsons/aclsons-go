import { useMemo, useState } from 'react'

export const PAGE_SIZE_OPTIONS = [25, 50, 75, 100] as const
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number]

export const DEFAULT_PAGE_SIZE: PageSize = 25

/**
 * Client-side pagination over an already-fully-fetched array — used for the
 * list pages backed by endpoints with no server-side pagination (categories,
 * CMS hero/faq/testimonials, users). Slices `items` for the current
 * page/limit; callers needing the *unpaginated* list too (e.g. reorder logic
 * that swaps adjacent display orders) should keep using the source array,
 * not `pageItems`.
 */
export function usePagination<T>(items: T[], initialLimit: PageSize = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1)
  const [limit, setLimitState] = useState<PageSize>(initialLimit)

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const page_ = Math.min(page, totalPages)

  const pageItems = useMemo(
    () => items.slice((page_ - 1) * limit, page_ * limit),
    [items, page_, limit],
  )

  function setLimit(newLimit: PageSize) {
    setLimitState(newLimit)
    setPage(1)
  }

  return { page: page_, setPage, limit, setLimit, pageItems, total, totalPages }
}
