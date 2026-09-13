import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

/** One row of a list page's mobile card view — the sm:hidden alternative to
 * a horizontally-scrolling table row. Tap-through to the same detail route
 * a table row's edit/detail link would go to. */
export function MobileCardRow({
  to,
  params,
  children,
}: {
  to: string
  params?: Record<string, string>
  children: ReactNode
}) {
  return (
    <Link to={to} params={params} className="flex items-center gap-3 border-b px-4 py-3 last:border-0 active:bg-muted/50">
      {children}
    </Link>
  )
}
