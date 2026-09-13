import { Link } from '@tanstack/react-router'
import { History } from 'lucide-react'

import { Button } from '@/components/ui/button'

/** Links from a list page's header to its dedicated "every item" history page.
 * Icon-only on mobile — these header action rows get cramped on a phone, and
 * "History" is the least-used of the bunch. */
export function HistoryButton({ to }: { to: string }) {
  return (
    <Button variant="outline" asChild size="icon" className="sm:h-9 sm:w-auto sm:px-4">
      <Link to={to} aria-label="History">
        <History className="h-4 w-4 sm:mr-1.5" />
        <span className="hidden sm:inline">History</span>
      </Link>
    </Button>
  )
}
