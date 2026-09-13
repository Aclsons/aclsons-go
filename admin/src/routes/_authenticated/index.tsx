import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'

import { me } from '@/api/auth'
import { getDashboard } from '@/api/dashboard'
import { OrderStatusBadge, OrderTypeBadge } from '@/components/badges'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatRupees, paiseToRupeesString } from '@/lib/format'
import { cn } from '@/lib/utils'

// First landing page for a user who can't see the dashboard — either an
// editor (role never includes it) or an admin whose dashboard permission
// was explicitly turned off from the Users detail page.
const FEATURE_FALLBACK_PATH: Record<string, string> = {
  products: '/products',
  orders: '/orders',
  customers: '/customers',
  categories: '/categories',
  contact: '/contact',
  cms: '/cms/hero',
}

export const Route = createFileRoute('/_authenticated/')({
  beforeLoad: async ({ context }) => {
    const { user } = await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })
    if (user.role === 'editor') {
      throw redirect({ to: '/cms/hero' })
    }
    if (!user.permissions.dashboard) {
      const fallback = Object.entries(FEATURE_FALLBACK_PATH).find(
        ([feature]) => user.permissions[feature as keyof typeof user.permissions],
      )
      throw redirect({ to: fallback ? fallback[1] : '/cms/hero' })
    }
  },
  component: DashboardPage,
})

function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: getDashboard })

  if (isLoading || !data) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  const { stats, latestOrders, topProducts } = data

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-lg font-semibold tracking-tight sm:text-xl">Dashboard</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Store activity at a glance</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Orders today" value={String(stats.totalOrdersToday)} delay={0} />
        <StatCard label="Orders this week" value={String(stats.totalOrdersWeek)} delay={50} />
        <StatCard label="Revenue this month" value={paiseToRupeesString(stats.revenueMonth)} prefix="₹" delay={100} />
        <StatCard
          label="Pending orders"
          value={String(stats.pendingOrders)}
          tone={stats.pendingOrders > 0 ? 'warn' : undefined}
          delay={150}
        />
      </div>

      <div
        className="grid min-w-0 gap-4 sm:gap-6 lg:grid-cols-3 animate-in fade-in-0 slide-in-from-bottom-2 duration-500"
        style={{ animationDelay: '150ms', animationFillMode: 'both' }}
      >
        <Card className="min-w-0 transition-shadow duration-200 hover:shadow-md lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b">
            <CardTitle className="text-sm font-semibold">Recent orders</CardTitle>
            <Link to="/orders" className="text-xs font-medium text-primary transition-colors hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="min-w-0 p-0">
            {latestOrders.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No orders yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {latestOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs">
                        <Link to="/orders/$orderId" params={{ orderId: String(order.id) }} className="hover:underline">
                          {order.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm">{order.shopperName}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <OrderTypeBadge type={order.orderType} />
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={order.orderStatus} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatRupees(order.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="border-b">
            <CardTitle className="text-sm font-semibold">Top products</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {topProducts.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No sales yet</p>
            ) : (
              <ul className="divide-y">
                {topProducts.map((p, i) => (
                  <li
                    key={p.productId}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-150 hover:bg-muted/50"
                  >
                    <span className="w-4 shrink-0 font-mono text-xs text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{p.title}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{p.totalQuantity} sold</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  prefix,
  tone,
  delay = 0,
}: {
  label: string
  value: string
  prefix?: string
  tone?: 'warn'
  delay?: number
}) {
  return (
    <div
      className="animate-fade-in-up rounded-md border bg-card px-3 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:px-5 sm:py-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-1 font-mono text-xl font-semibold leading-none tracking-tight sm:mt-1.5 sm:text-[1.75rem]',
          tone === 'warn' && 'text-amber-700 dark:text-amber-400',
        )}
      >
        {prefix && (
          <span className="mr-0.5 text-sm font-medium text-muted-foreground align-baseline sm:text-lg">{prefix}</span>
        )}
        {value}
      </p>
    </div>
  )
}
