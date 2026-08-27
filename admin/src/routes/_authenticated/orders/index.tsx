import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { listOrders } from '@/api/orders'
import { OrderStatusBadge, OrderTypeBadge } from '@/components/badges'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { Button } from '@/components/ui/button'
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
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)

  const { data, isLoading } = useQuery({
    queryKey: ['orders', { status, page, limit }],
    queryFn: () => listOrders({ status, page, limit }),
  })

  return (
    <div className="flex h-full flex-col gap-4">
      <ListPageHeader title="Orders" />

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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 ? (
                <EmptyTableRow colSpan={6}>No orders found</EmptyTableRow>
              ) : (
                data.items.map((order) => (
                  <TableRow key={order.id} className="cursor-pointer">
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
