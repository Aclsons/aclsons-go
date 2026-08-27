import { Badge } from '@/components/ui/badge'
import { ROLE_LABELS, type OrderType, type Role } from '@/types/api'

export function OrderTypeBadge({ type }: { type: OrderType }) {
  return (
    <Badge variant={type === 'delivery' ? 'blue' : 'green'}>
      {type === 'delivery' ? 'Delivery' : 'Pickup'}
    </Badge>
  )
}

const STATUS_VARIANTS: Record<string, 'yellow' | 'blue' | 'indigo' | 'green' | 'red' | 'gray'> = {
  pending: 'yellow',
  accepted: 'blue',
  ready: 'indigo',
  completed: 'green',
  canceled: 'red',
  rejected: 'red',
}

export function OrderStatusBadge({ status }: { status: string }) {
  const variant = STATUS_VARIANTS[status] ?? 'gray'
  return <Badge variant={variant}>{status.charAt(0).toUpperCase() + status.slice(1)}</Badge>
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? 'green' : 'gray'}>{active ? 'Active' : 'Inactive'}</Badge>
}

const ROLE_VARIANTS: Record<string, 'indigo' | 'blue' | 'gray'> = {
  super_admin: 'indigo',
  admin: 'blue',
  editor: 'gray',
}

export function RoleBadge({ role }: { role: string }) {
  return <Badge variant={ROLE_VARIANTS[role] ?? 'gray'}>{ROLE_LABELS[role as Role] ?? role}</Badge>
}
