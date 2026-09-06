import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { listAuditFields, listAuditLog } from '@/api/audit'
import { AUDIT_ACTION_LABELS, AuditActionBadge } from '@/components/badges'
import { Avatar } from '@/components/avatar'
import { ListShell } from '@/components/list-shell'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDate } from '@/lib/format'
import { DEFAULT_PAGE_SIZE, type PageSize } from '@/lib/pagination'
import type { AuditAction, AuditEntityType, AuditFieldChange } from '@/types/api'

// Radix Select reserves "" for "no selection", so filters use this sentinel
// for "don't filter" instead of undefined/empty string.
const ALL = 'all'

function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  return String(v)
}

const ACTION_OPTIONS: { value: string; label: string }[] = [
  { value: ALL, label: 'All statuses' },
  { value: 'create', label: AUDIT_ACTION_LABELS.create },
  { value: 'update', label: AUDIT_ACTION_LABELS.update },
  { value: 'delete', label: AUDIT_ACTION_LABELS.delete },
]

// Only the customer entity's entity_label doubles as a meaningful "topic"
// (Name/Phone/Email/Password/Address: X) rather than an item's own name —
// so this data-type filter is a fixed list only there.
const CUSTOMER_LABEL_OPTIONS: { value: string; label: string }[] = [
  { value: ALL, label: 'All data types' },
  { value: 'Name', label: 'Name' },
  { value: 'Phone', label: 'Phone' },
  { value: 'Email', label: 'Email' },
  { value: 'Password', label: 'Password' },
  { value: 'Address', label: 'Address' },
]

/**
 * The edit-history timeline shown on every admin content page — scoped to
 * one item (pass entityId) or the whole entity type (omit it, e.g. every
 * FAQ ever created/edited/deleted).
 */
export function AuditHistory({ entityType, entityId }: { entityType: AuditEntityType; entityId?: number }) {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)
  const [action, setAction] = useState(ALL)
  const [dataType, setDataType] = useState(ALL)

  const isCustomer = entityType === 'customer'

  const { data: fieldsData } = useQuery({
    queryKey: ['audit-fields', entityType, entityId],
    queryFn: () => listAuditFields({ entityType, entityId }),
    enabled: !isCustomer,
  })
  const dataTypeOptions = isCustomer
    ? CUSTOMER_LABEL_OPTIONS
    : [{ value: ALL, label: 'All data types' }, ...(fieldsData?.fields ?? []).map((f) => ({ value: f, label: f }))]

  const actionParam = action === ALL ? undefined : (action as AuditAction)
  const labelParam = isCustomer && dataType !== ALL ? dataType : undefined
  const fieldParam = !isCustomer && dataType !== ALL ? dataType : undefined

  const { data, isLoading } = useQuery({
    queryKey: ['audit', entityType, entityId, actionParam, labelParam, fieldParam, page, limit],
    queryFn: () =>
      listAuditLog({ entityType, entityId, action: actionParam, label: labelParam, field: fieldParam, page, limit }),
  })

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Select
          value={action}
          onValueChange={(v) => {
            setAction(v)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTION_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(isCustomer || dataTypeOptions.length > 1) && (
          <Select
            value={dataType}
            onValueChange={(v) => {
              setDataType(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dataTypeOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(n) => {
            setLimit(n)
            setPage(1)
          }}
          scrollClassName="divide-y"
        >
          {data.items.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No history matches these filters</p>
          ) : (
            data.items.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 sm:flex-nowrap">
                {/* Who — fixed width */}
                <div className="flex w-full items-center gap-2.5 sm:w-44 sm:shrink-0">
                  <Avatar name={entry.actorName} email={entry.actorEmail ?? entry.actorName} size="sm" />
                  <span className="truncate text-sm font-medium text-foreground">{entry.actorName}</span>
                </div>

                {/* What — fixed width */}
                <div className="flex w-full items-center gap-2 sm:w-64 sm:shrink-0">
                  <AuditActionBadge action={entry.action} />
                  <span className="truncate font-medium text-foreground" title={entry.entityLabel}>
                    {entry.entityLabel}
                  </span>
                </div>

                {/* Changes — flexes to fill whatever width is left, wraps as needed */}
                <div className="order-last min-w-0 flex-1 sm:order-none">
                  {entry.changes && Object.keys(entry.changes).length > 0 ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-1">
                      {Object.entries(entry.changes).map(([field, change]: [string, AuditFieldChange]) => (
                        <span key={field} className="text-xs">
                          <span className="text-muted-foreground">{field}: </span>
                          <span className="font-mono">{formatValue(change.from)}</span>
                          <span className="text-muted-foreground"> → </span>
                          <span className="font-mono font-medium text-foreground">{formatValue(change.to)}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>

                {/* When — anchored to the far right */}
                <div className="w-full shrink-0 text-xs text-muted-foreground sm:w-auto sm:text-right">
                  {formatDate(entry.createdAt)}
                </div>
              </div>
            ))
          )}
        </ListShell>
      )}
    </div>
  )
}
