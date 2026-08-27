import { useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { listProducts } from '@/api/products'
import { resolveAssetUrl } from '@/api/client'
import { ActiveBadge } from '@/components/badges'
import { EditLink } from '@/components/edit-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DEFAULT_PAGE_SIZE, type PageSize } from '@/lib/pagination'
import { formatRupees } from '@/lib/format'

export const Route = createFileRoute('/_authenticated/products/')({
  component: ProductsListPage,
})

function ProductsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)

  const { data, isLoading } = useQuery({
    queryKey: ['products', { search, page, limit }],
    queryFn: () => listProducts({ search, page, limit }),
  })

  return (
    <div className="flex h-full flex-col gap-4">
      <ListPageHeader title="Products" action={<Button onClick={() => navigate({ to: '/products/new' })}>Add Product</Button>} />

      <Input
        placeholder="Search products…"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
        className="max-w-sm shrink-0"
      />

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
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 ? (
                <EmptyTableRow colSpan={6}>No products found</EmptyTableRow>
              ) : (
                data.items.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {p.images[0] ? (
                          <img
                            src={resolveAssetUrl(p.images[0].imageUrl) ?? undefined}
                            alt=""
                            className="h-10 w-10 rounded object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded bg-muted" />
                        )}
                        <div>
                          <div className="font-medium">{p.title}</div>
                          {p.packetSize && <div className="text-xs text-muted-foreground">{p.packetSize}</div>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.productCode}</TableCell>
                    <TableCell className="text-muted-foreground">{p.categoryName ?? '—'}</TableCell>
                    <TableCell>{formatRupees(p.price)}</TableCell>
                    <TableCell>
                      <ActiveBadge active={p.active} />
                    </TableCell>
                    <TableCell className="text-right">
                      <EditLink to="/products/$productId" params={{ productId: String(p.id) }} />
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
