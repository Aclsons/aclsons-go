import { colorForEmail, initialFor } from '@/lib/avatar-color'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-14 w-14 text-xl',
}

/** A colored-initial avatar — color is a deterministic hash of the email, so the same person always gets the same color. */
export function Avatar({
  name,
  email,
  size = 'md',
  className,
}: {
  name?: string | null
  email: string
  size?: keyof typeof SIZES
  className?: string
}) {
  return (
    <div
      className={cn('flex shrink-0 items-center justify-center rounded-full font-semibold text-white', SIZES[size], className)}
      style={{ backgroundColor: colorForEmail(email) }}
    >
      {initialFor(name, email)}
    </div>
  )
}
