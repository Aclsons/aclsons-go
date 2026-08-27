import { Link } from '@tanstack/react-router'
import { Pencil } from 'lucide-react'

/** The pencil-icon "Edit" link used in every list page's last column. */
export function EditLink({ to, params }: { to: string; params?: Record<string, string> }) {
  return (
    <Link to={to} params={params} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
      <Pencil className="h-3.5 w-3.5" />
      Edit
    </Link>
  )
}
