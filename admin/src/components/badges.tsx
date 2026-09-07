import { Mail } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import {
  FEATURE_LABELS,
  FEATURES,
  ROLE_LABELS,
  type AuditAction,
  type NotificationPrefs,
  type OrderType,
  type Role,
  type UserPermissions,
} from '@/types/api'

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

/** Compact "what can this user reach" summary — used on the Users list so
 * per-user access set from the detail page is visible without opening it. */
export function PermissionsSummary({ role, permissions }: { role: string; permissions: UserPermissions }) {
  if (role === 'super_admin') {
    return <span className="text-xs text-muted-foreground">Full access</span>
  }
  const enabled = FEATURES.filter((f) => permissions[f])
  if (enabled.length === 0) {
    return <span className="text-xs text-muted-foreground">No access</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {enabled.map((f) => (
        <Badge key={f} variant="gray" className="font-normal">
          {FEATURE_LABELS[f]}
        </Badge>
      ))}
    </div>
  )
}

/** Compact "what does this user get alerted about" summary, mirroring
 * PermissionsSummary — the mail icon is a placeholder for a future
 * multi-channel indicator once phone/WhatsApp delivery ships. */
export function NotificationsSummary({ notifications }: { notifications: NotificationPrefs }) {
  const events: string[] = []
  if (notifications.notifyNewOrder) events.push('New orders')
  if (notifications.notifyContactSubmission) events.push('Contact submissions')

  if (events.length === 0) {
    return <span className="text-xs text-muted-foreground">Off</span>
  }
  return (
    <div className="flex flex-wrap items-center gap-1">
      {notifications.channelEmail && <Mail className="h-3.5 w-3.5 text-muted-foreground" />}
      {events.map((e) => (
        <Badge key={e} variant="blue" className="font-normal">
          {e}
        </Badge>
      ))}
    </div>
  )
}
