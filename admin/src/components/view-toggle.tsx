import { LayoutGrid, List } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { ViewMode } from '@/lib/view-mode'

/** List/grid switcher for a list page — see lib/view-mode.ts for the persisted state. */
export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div className="flex items-center gap-0.5 rounded-md border p-0.5">
      <Button
        type="button"
        variant={value === 'list' ? 'secondary' : 'ghost'}
        size="icon"
        className="h-8 w-8"
        onClick={() => onChange('list')}
        aria-label="List view"
        aria-pressed={value === 'list'}
      >
        <List className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant={value === 'grid' ? 'secondary' : 'ghost'}
        size="icon"
        className="h-8 w-8"
        onClick={() => onChange('grid')}
        aria-label="Grid view"
        aria-pressed={value === 'grid'}
      >
        <LayoutGrid className="h-4 w-4" />
      </Button>
    </div>
  )
}
