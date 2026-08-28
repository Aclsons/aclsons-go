import { Link } from '@tanstack/react-router'
import { History } from 'lucide-react'

import { Button } from '@/components/ui/button'

/** Links from a list page's header to its dedicated "every item" history page. */
export function HistoryButton({ to }: { to: string }) {
  return (
    <Button variant="outline" asChild>
      <Link to={to}>
        <History className="mr-1.5 h-4 w-4" />
        History
      </Link>
    </Button>
  )
}
