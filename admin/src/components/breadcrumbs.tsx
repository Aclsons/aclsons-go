import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'

import { cn } from '@/lib/utils'

const SEGMENT_LABELS: Record<string, string> = {
  products: 'Products',
  orders: 'Orders',
  categories: 'Categories',
  contact: 'Contact Submissions',
  cms: 'Content',
  hero: 'Hero Slides',
  faq: 'FAQ',
  testimonials: 'Testimonials',
  users: 'Users',
  account: 'Account',
  new: 'New',
  history: 'History',
}

// Label to use for a numeric/id path segment, keyed by its parent segment.
const DETAIL_LABELS: Record<string, string> = {
  products: 'Edit Product',
  orders: 'Order Details',
  categories: 'Edit Category',
  hero: 'Edit Slide',
  faq: 'Edit FAQ',
  testimonials: 'Edit Testimonial',
}

// Segments that are just URL grouping — no route actually lives at that path.
const NON_ROUTABLE = new Set(['cms'])

interface Crumb {
  label: string
  href: string
  isLink: boolean
}

function buildCrumbs(pathname: string): Crumb[] {
  const segments = pathname.split('/').filter(Boolean)
  const crumbs: Crumb[] = [{ label: 'Dashboard', href: '/', isLink: true }]

  let acc = ''
  segments.forEach((segment, i) => {
    acc += `/${segment}`
    const parent = segments[i - 1]
    const label =
      segment === 'new' ? 'New' : (SEGMENT_LABELS[segment] ?? (parent && DETAIL_LABELS[parent]) ?? segment)
    crumbs.push({ label, href: acc, isLink: !NON_ROUTABLE.has(segment) })
  })

  return crumbs
}

/** Breadcrumb trail — a consistent top section shown above every page except the dashboard root. */
export function PageHeader() {
  const location = useLocation()
  const crumbs = buildCrumbs(location.pathname)

  if (crumbs.length <= 1) return null

  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex min-w-0 items-center gap-1.5 overflow-hidden text-sm text-muted-foreground">
      {crumbs.map((crumb, i) => {
        const isLast = i === crumbs.length - 1
        return (
          <Fragment key={crumb.href}>
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/50" />}
            {crumb.isLink && !isLast ? (
              <Link to={crumb.href} className="shrink-0 truncate transition-colors hover:text-foreground">
                {crumb.label}
              </Link>
            ) : (
              <span className={cn('truncate', isLast && 'font-medium text-foreground')}>{crumb.label}</span>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
