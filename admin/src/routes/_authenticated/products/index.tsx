import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Download } from 'lucide-react'
import { useState } from 'react'

import { listCategories } from '@/api/categories'
import { listProducts, type ProductSort } from '@/api/products'
import { API_BASE_URL, resolveAssetUrl } from '@/api/client'
import { ActiveBadge } from '@/components/badges'
import { EditLink } from '@/components/edit-link'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { MobileCardRow } from '@/components/mobile-card-row'
import { ViewToggle } from '@/components/view-toggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { triggerDownload } from '@/lib/download'
import { DEFAULT_PAGE_SIZE, type PageSize } from '@/lib/pagination'
import { useViewMode } from '@/lib/view-mode'
import { cn } from '@/lib/utils'
import { formatRupees } from '@/lib/format'
import type { Product } from '@/types/api'

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name (A-Z)' },
  { value: 'name-desc', label: 'Name (Z-A)' },
  { value: 'price-asc', label: 'Price (low to high)' },
  { value: 'price-desc', label: 'Price (high to low)' },
]

export const Route = createFileRoute('/_authenticated/products/')({
  component: ProductsListPage,
})

function ProductGrid({ items, className }: { items: Product[]; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5', className)}>
      {items.map((p) => (
        <Link
          key={p.id}
          to="/products/$productId"
          params={{ productId: String(p.id) }}
          className="group rounded-lg border bg-card p-3 transition-shadow hover:shadow-md active:shadow-md"
        >
          <div className="aspect-square overflow-hidden rounded-md bg-muted">
            {p.images[0] && (
              <img
                src={resolveAssetUrl(p.images[0].imageUrl) ?? undefined}
                alt=""
                className="h-full w-full object-cover transition-transform group-hover:scale-105"
              />
            )}
          </div>
          <div className="mt-2 space-y-1">
            <p className="line-clamp-2 text-sm font-medium">{p.title}</p>
            <p className="truncate text-xs text-muted-foreground">{p.categoryName ?? '—'}</p>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-sm font-semibold">{formatRupees(p.price)}</span>
              <ActiveBadge active={p.active} />
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}

// The "list" side of the grid/list toggle, for mobile — a table always
// horizontal-scrolls on a phone, so this isn't the desktop table shrunk
// down; it's a real single-column row layout (thumbnail + name/category +
// price/status), visibly distinct from the 2-column ProductGrid "grid" view
// above it rather than silently rendering the same cards either way.
function ProductListRows({ items, className }: { items: Product[]; className?: string }) {
  return (
    <div className={className}>
      {items.map((p) => (
        <MobileCardRow key={p.id} to="/products/$productId" params={{ productId: String(p.id) }}>
          {p.images[0] ? (
            <img
              src={resolveAssetUrl(p.images[0].imageUrl) ?? undefined}
              alt=""
              className="h-11 w-11 shrink-0 rounded object-cover"
            />
          ) : (
            <div className="h-11 w-11 shrink-0 rounded bg-muted" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{p.title}</p>
            <p className="truncate text-xs text-muted-foreground">{p.categoryName ?? '—'}</p>
          </div>
          <div className="shrink-0 space-y-1 text-right">
            <div className="text-sm font-semibold">{formatRupees(p.price)}</div>
            <ActiveBadge active={p.active} />
          </div>
        </MobileCardRow>
      ))}
    </div>
  )
}

function ProductsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('all')
  const [sort, setSort] = useState<ProductSort>('newest')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)
  const [view, setView] = useViewMode('products')

  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: listCategories })

  const { data, isLoading } = useQuery({
    queryKey: ['products', { search, categoryId, sort, page, limit }],
    queryFn: () =>
      listProducts({
        search,
        categoryId: categoryId !== 'all' ? Number(categoryId) : undefined,
        sort,
        page,
        limit,
      }),
  })

  function handleExport() {
    // Same filters currently applied to the list — no search/category means
    // "export everything", exactly matching what's on screen (minus paging).
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (categoryId !== 'all') params.set('categoryId', categoryId)
    params.set('sort', sort)
    triggerDownload(`${API_BASE_URL}/products/export?${params.toString()}`)
  }

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="Products"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/products/history" />
            <Button variant="outline" size="icon" className="sm:h-9 sm:w-auto sm:px-4" onClick={handleExport} aria-label="Export">
              <Download className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button onClick={() => navigate({ to: '/products/new' })}>Add Product</Button>
          </div>
        }
      />

      {/* Search gets its own row (it wants real width to type into); category/
          sort/view share a second row via flex-1 so they sit compactly
          side-by-side on mobile instead of each stacking full-width. */}
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Input
          placeholder="Search products…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          className="w-full sm:max-w-sm"
        />

        <div className="flex gap-2">
          <Select
            value={categoryId}
            onValueChange={(v) => {
              setCategoryId(v)
              setPage(1)
            }}
          >
            <SelectTrigger className="min-w-0 flex-1 sm:w-44 sm:flex-none">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories?.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sort}
            onValueChange={(v) => {
              setSort(v as ProductSort)
              setPage(1)
            }}
          >
            <SelectTrigger className="min-w-0 flex-1 sm:w-48 sm:flex-none">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <ViewToggle value={view} onChange={setView} />
        </div>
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
        >
          {view === 'grid' ? (
            data.items.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No products found</p>
            ) : (
              <ProductGrid items={data.items} />
            )
          ) : (
            <>
              {/* Mobile: real list rows (not the desktop table, which always
                  horizontal-scrolls on a phone) — genuinely distinct from
                  the grid view above, not the same cards either way. */}
              <div className="sm:hidden">
                {data.items.length === 0 ? (
                  <p className="p-8 text-center text-sm text-muted-foreground">No products found</p>
                ) : (
                  <ProductListRows items={data.items} />
                )}
              </div>

              <div className="hidden sm:block">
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
              </div>
            </>
          )}
        </ListShell>
      )}
    </div>
  )
}
