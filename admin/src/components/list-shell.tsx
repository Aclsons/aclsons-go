import type { ReactNode } from 'react'

import { ListFooter, type ListFooterProps } from '@/components/list-footer'
import { cn } from '@/lib/utils'

/**
 * The fixed-height, internally-scrolling, paginated container every list page
 * renders its content in — a bordered white card with the scroll region on
 * top and the rows-per-page/pagination footer pinned below it.
 */
export function ListShell({
  children,
  scrollClassName,
  ...footer
}: { children: ReactNode; scrollClassName?: string } & ListFooterProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-md border bg-card">
      <div className={cn('flex-1 overflow-y-auto', scrollClassName)}>{children}</div>
      <ListFooter {...footer} />
    </div>
  )
}
