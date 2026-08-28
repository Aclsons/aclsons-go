import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { listAuditLog } from '@/api/audit'
import { AuditActionBadge } from '@/components/badges'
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
          <div key={entry.id} className="p-4">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <AuditActionBadge action={entry.action} />
              <span className="font-medium text-foreground">{entry.entityLabel}</span>
            </div>
            <p className="mb-2 text-xs text-muted-foreground">
              {entry.actorName} · {formatDate(entry.createdAt)}
            </p>
            {entry.changes && Object.keys(entry.changes).length > 0 && (
              <ul className="space-y-1 rounded-md bg-muted/40 p-3">
                {Object.entries(entry.changes).map(([field, change]: [string, AuditFieldChange]) => (
                  <li key={field} className="text-xs">
                    <span className="text-muted-foreground">{field}: </span>
                    <span className="font-mono">{formatValue(change.from)}</span>
                    <span className="text-muted-foreground"> → </span>
                    <span className="font-mono font-medium text-foreground">{formatValue(change.to)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))
      )}
    </ListShell>
  )
}
