import { ArrowDown, ArrowUp } from 'lucide-react'

export function OrderButtons({
  onUp,
  onDown,
  upDisabled,
  downDisabled,
}: {
  onUp: () => void
  onDown: () => void
  upDisabled?: boolean
  downDisabled?: boolean
}) {
  return (
    <div className="flex gap-1">
      <button
        type="button"
        onClick={onUp}
        disabled={upDisabled}
        className="rounded border p-1 hover:bg-accent disabled:opacity-30"
        title="Move up"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDown}
        disabled={downDisabled}
        className="rounded border p-1 hover:bg-accent disabled:opacity-30"
        title="Move down"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
