import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { listAuditLog } from '@/api/audit'
import { AuditActionBadge } from '@/components/badges'
import { Avatar } from '@/components/avatar'
import { ListShell } from '@/components/list-shell'
import { formatDate } from '@/lib/format'
import { DEFAULT_PAGE_SIZE, type PageSize } from '@/lib/pagination'
import type { AuditEntityType, AuditFieldChange } from '@/types/api'

function formatValue(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  return String(v)
}

/**
 * The edit-history timeline shown on every admin content page — scoped to
 * one item (pass entityId) or the whole entity type (omit it, e.g. every
 * FAQ ever created/edited/deleted).
 */
export function AuditHistory({ entityType, entityId }: { entityType: AuditEntityType; entityId?: number }) {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)

  const { data, isLoading } = useQuery({
    queryKey: ['audit', entityType, entityId, page, limit],
    queryFn: () => listAuditLog({ entityType, entityId, page, limit }),
  })

  if (isLoading || !data) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  return (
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
        <p className="p-6 text-center text-sm text-muted-foreground">No history yet</p>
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
  )
}
