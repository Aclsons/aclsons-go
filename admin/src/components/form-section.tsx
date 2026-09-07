import type { ComponentType, ReactNode } from 'react'

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

/** One card-bounded group of fields within a form — the building block every edit/new page is made of. */
export function FormSection({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <Card>
      <CardHeader className="border-b py-4">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-5 pt-5">{children}</CardContent>
      {footer && <CardFooter className="justify-end gap-2 border-t bg-muted/30 py-3">{footer}</CardFooter>}
    </Card>
  )
}

/** A labeled on/off row — used for Active/Featured-style flags inside a FormSection. */
export function ToggleRow({
  label,
  description,
  icon: Icon,
  checked,
  onCheckedChange,
  disabled,
  className,
}: {
  label: string
  description?: string
  /** Optional leading icon, e.g. a channel or feature glyph — vertically centered with the label. */
  icon?: ComponentType<{ className?: string }>
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{label}</p>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  )
}
