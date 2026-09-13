import type { ReactNode } from 'react'

import { ListFooter, type ListFooterProps } from '@/components/list-footer'
import { cn } from '@/lib/utils'

/**
 * The fixed-height, internally-scrolling, paginated container every list page
 * renders its content in — a bordered white card with the scroll region on
 * top and the rows-per-page/pagination footer pinned below it.
 *
 * min-w-0 matters here: this is a direct child of a flex column (the page's
 * root div), and flex items default to min-width:auto, which lets a wide
 * child (an un-shrunk table) force this box — and the whole page along with
 * it — wider than the viewport instead of scrolling internally. Without it,
 * any table wider than the phone screen drags the entire page sideways
 * rather than just scrolling inside its own overflow-auto wrapper.
 */
export function ListShell({
  children,
  scrollClassName,
  ...footer
}: { children: ReactNode; scrollClassName?: string } & ListFooterProps) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col rounded-md border bg-card">
      <div className={cn('min-w-0 flex-1 overflow-y-auto', scrollClassName)}>{children}</div>
      <ListFooter {...footer} />
    </div>
  )
}
