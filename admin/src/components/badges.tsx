import { Badge } from '@/components/ui/badge'
import { ROLE_LABELS, type AuditAction, type OrderType, type Role } from '@/types/api'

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

export function CustomerStatusBadge({ status }: { status: string }) {
  const active = status === 'active'
  return <Badge variant={active ? 'green' : 'gray'}>{active ? 'Active' : 'Not signed up'}</Badge>
}

const ROLE_VARIANTS: Record<string, 'indigo' | 'blue' | 'gray'> = {
  super_admin: 'indigo',
  admin: 'blue',
  editor: 'gray',
}

export function RoleBadge({ role }: { role: string }) {
  return <Badge variant={ROLE_VARIANTS[role] ?? 'gray'}>{ROLE_LABELS[role as Role] ?? role}</Badge>
}

const AUDIT_ACTION_VARIANTS: Record<AuditAction, 'green' | 'blue' | 'red'> = {
  create: 'green',
  update: 'blue',
  delete: 'red',
}

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
}

export function AuditActionBadge({ action }: { action: AuditAction }) {
  return <Badge variant={AUDIT_ACTION_VARIANTS[action]}>{AUDIT_ACTION_LABELS[action]}</Badge>
}
