import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PAGE_SIZE_OPTIONS, type PageSize } from '@/lib/pagination'

export interface ListFooterProps {
  page: number
  totalPages: number
  total: number
  limit: PageSize
  onPageChange: (page: number) => void
  onLimitChange: (limit: PageSize) => void
}

/** Pagination + rows-per-page control, pinned under a scrollable list/table. */
export function ListFooter({ page, totalPages, total, limit, onPageChange, onLimitChange }: ListFooterProps) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-t bg-card px-2 py-2 sm:gap-3 sm:px-4 sm:py-3">
      <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground sm:gap-2 sm:text-sm">
        <span className="hidden sm:inline">Rows per page</span>
        <Select value={String(limit)} onValueChange={(v) => onLimitChange(Number(v) as PageSize)}>
          <SelectTrigger className="h-7 w-[60px] px-2 text-xs sm:h-8 sm:w-[72px] sm:px-3 sm:text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZE_OPTIONS.map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:gap-3 sm:text-sm">
        <span className="whitespace-nowrap font-mono text-[11px] sm:text-xs">
          {from}–{to} of {total}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7 sm:h-8 sm:w-8"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7 sm:h-8 sm:w-8"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
