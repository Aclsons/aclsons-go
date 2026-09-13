import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { listOrders } from '@/api/orders'
import { OrderStatusBadge, OrderTypeBadge } from '@/components/badges'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { DetailLink } from '@/components/detail-link'
import { ExportOrdersDialog } from '@/components/orders/ExportOrdersDialog'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { MobileCardRow } from '@/components/mobile-card-row'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DEFAULT_PAGE_SIZE, type PageSize } from '@/lib/pagination'
import { formatDate, formatRupees } from '@/lib/format'

export const Route = createFileRoute('/_authenticated/orders/')({
  component: OrdersListPage,
})

const TABS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Ready', value: 'ready' },
  { label: 'Completed', value: 'completed' },
  { label: 'Canceled', value: 'canceled' },
]

function OrdersListPage() {
  const [status, setStatus] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)

  // Debounce the search box so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(handle)
  }, [searchInput])

  const { data, isLoading } = useQuery({
    queryKey: ['orders', { status, search, page, limit }],
    queryFn: () => listOrders({ status, search, page, limit }),
  })

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="Orders"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/orders/history" />
            <ExportOrdersDialog />
          </div>
        }
      />

      <Input
        placeholder="Search by order #, customer name, or phone…"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="max-w-sm shrink-0"
      />

      <div className="flex shrink-0 flex-wrap gap-1">
        {TABS.map((tab) => (
          <Button
            key={tab.value}
            variant={status === tab.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setStatus(tab.value)
              setPage(1)
            }}
          >
            {tab.label}
          </Button>
        ))}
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
          {/* Mobile: stacked cards instead of a horizontally-scrolling table */}
          <div className="sm:hidden">
            {data.items.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No orders found</p>
            ) : (
              data.items.map((order) => (
                <MobileCardRow key={order.id} to="/orders/$orderId" params={{ orderId: String(order.id) }}>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{order.orderNumber}</span>
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>
                    <div className="truncate text-sm font-medium">{order.shopperName}</div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <OrderTypeBadge type={order.orderType} />
                      <span>{formatDate(order.createdAt)}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-sm font-semibold">{formatRupees(order.total)}</div>
                </MobileCardRow>
              ))
            )}
          </div>

          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 ? (
                  <EmptyTableRow colSpan={7}>No orders found</EmptyTableRow>
                ) : (
                  data.items.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs">
                        <Link to="/orders/$orderId" params={{ orderId: String(order.id) }} className="hover:underline">
                          {order.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div>{order.shopperName}</div>
                        <div className="text-xs text-muted-foreground">{order.phoneNumber}</div>
                      </TableCell>
                      <TableCell>
                        <OrderTypeBadge type={order.orderType} />
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={order.orderStatus} />
                      </TableCell>
                      <TableCell className="text-right">{formatRupees(order.total)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <DetailLink to="/orders/$orderId" params={{ orderId: String(order.id) }} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </ListShell>
      )}
    </div>
  )
}
