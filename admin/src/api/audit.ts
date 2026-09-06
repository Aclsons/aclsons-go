import { api } from '@/api/client'
import type { AuditAction, AuditEntityType, AuditLogEntry, Paginated } from '@/types/api'

export interface AuditListParams {
  entityType: AuditEntityType
  entityId?: number
  action?: AuditAction
  label?: string
  field?: string
  page?: number
  limit?: number
}

function buildQuery(params: object) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params) as [string, string | number | undefined][]) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function listAuditLog(params: AuditListParams) {
  return api.get<Paginated<AuditLogEntry>>(`/audit${buildQuery(params)}`)
}

export function listAuditFields(params: { entityType: AuditEntityType; entityId?: number }) {
  return api.get<{ fields: string[] }>(`/audit/fields${buildQuery(params)}`)
}
