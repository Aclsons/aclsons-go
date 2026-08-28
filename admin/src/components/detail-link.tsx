import { Link } from '@tanstack/react-router'
import { Eye } from 'lucide-react'

/** The eye-icon "Detail" link used in the last column of read-mostly lists (e.g. Orders). */
export function DetailLink({ to, params }: { to: string; params?: Record<string, string> }) {
  return (
    <Link to={to} params={params} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <Eye className="h-3.5 w-3.5" />
      Detail
    </Link>
  )
}
