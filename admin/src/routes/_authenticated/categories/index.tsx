import { useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { resolveAssetUrl } from '@/api/client'
import { listCategories } from '@/api/categories'
import { ActiveBadge } from '@/components/badges'
import { EditLink } from '@/components/edit-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { Button } from '@/components/ui/button'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePagination } from '@/lib/pagination'

export const Route = createFileRoute('/_authenticated/categories/')({
  component: CategoriesListPage,
})

function CategoriesListPage() {
  const navigate = useNavigate()
  const { data, isLoading } = useQuery({ queryKey: ['categories'], queryFn: listCategories })
  const { page, setPage, limit, setLimit, pageItems, total, totalPages } = usePagination(data ?? [])

  return (
    <div className="flex h-full flex-col gap-4">
      <ListPageHeader
        title="Categories"
        action={<Button onClick={() => navigate({ to: '/categories/new' })}>Add Category</Button>}
      />

      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={setLimit}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Order</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.length === 0 ? (
                <EmptyTableRow colSpan={5}>No categories yet</EmptyTableRow>
              ) : (
                pageItems.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {c.imageUrl ? (
                          <img
                            src={resolveAssetUrl(c.imageUrl) ?? undefined}
                            alt=""
                            className="h-8 w-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs">
                            {c.name.charAt(0)}
                          </div>
                        )}
                        {c.name}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.slug}</TableCell>
                    <TableCell>
                      <ActiveBadge active={c.isActive} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.displayOrder}</TableCell>
                    <TableCell className="text-right">
                      <EditLink to="/categories/$categoryId" params={{ categoryId: String(c.id) }} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ListShell>
      )}
    </div>
  )
}
