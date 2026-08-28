import { useLocation, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { cn } from '@/lib/utils'

/**
 * Drop into a secondary page (a "new" form or an id-keyed detail/edit page)
 * to navigate back to that section's list page. Not part of the shared top
 * bar — each page places it wherever fits its own header.
 */
export function BackButton({ className }: { className?: string }) {
  const location = useLocation()
  const navigate = useNavigate()

  const segments = location.pathname.split('/').filter(Boolean)
  const parentHref = `/${segments.slice(0, -1).join('/')}`

  return (
    <button
      type="button"
      onClick={() => navigate({ to: parentHref })}
      className={cn(
        'group inline-flex shrink-0 self-start items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm text-muted-foreground transition-all duration-150 hover:border-foreground/30 hover:bg-secondary hover:text-foreground active:scale-95',
        className,
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5" />
      Back
    </button>
  )
}
