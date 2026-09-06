import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, MapPin, PackageOpen, Star } from 'lucide-react'
import { useState } from 'react'

import { getCustomer, getCustomerCart, listCustomerAddresses, listCustomerOrders } from '@/api/customers'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { Avatar } from '@/components/avatar'
import { Badge } from '@/components/ui/badge'
import { BackButton } from '@/components/back-button'
import { CustomerStatusBadge, OrderStatusBadge, OrderTypeBadge } from '@/components/badges'
import { resolveAssetUrl } from '@/api/client'
import { DetailLink } from '@/components/detail-link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatRupees } from '@/lib/format'

export const Route = createFileRoute('/_authenticated/customers/$customerId')({
  component: CustomerDetailPage,
})

function CustomerDetailPage() {
  const { customerId } = Route.useParams()
  const id = Number(customerId)

  const { data, isLoading } = useQuery({ queryKey: ['customer', id], queryFn: () => getCustomer(id) })

  if (isLoading || !data) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  const { customer } = data

  return (
    <div className="space-y-6">
      <BackButton />
      <div className="flex flex-wrap items-center gap-3">
        <Avatar name={customer.name} email={customer.email} size="lg" />
        <h1 className="text-xl font-semibold">{customer.name ?? 'Unnamed customer'}</h1>
        <CustomerStatusBadge status={customer.status} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Email</p>
            <p className="font-medium">{customer.email}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Phone</p>
            <p className="font-medium">{customer.phone ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Member Since</p>
            <p className="font-medium">{formatDate(customer.memberSince)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last Login</p>
            <p className="font-medium">{customer.lastLoginAt ? formatDate(customer.lastLoginAt) : 'Never logged in'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Orders</p>
            <p className="font-medium">{customer.orderCount}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Spent</p>
            <p className="font-medium">{formatRupees(customer.totalSpent)}</p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="cart">Cart</TabsTrigger>
          <TabsTrigger value="addresses">Addresses</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="orders">
          <CustomerOrdersTab customerId={id} />
        </TabsContent>

        <TabsContent value="cart">
          <CustomerCartTab customerId={id} />
        </TabsContent>

        <TabsContent value="addresses">
          <CustomerAddressesTab customerId={id} />
        </TabsContent>

        <TabsContent value="activity">
          <AuditHistory entityType="customer" entityId={id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function CustomerOrdersTab({ customerId }: { customerId: number }) {
  const [page, setPage] = useState(1)
  const limit = 10

  const { data, isLoading } = useQuery({
    queryKey: ['customer-orders', customerId, page],
    queryFn: () => listCustomerOrders(customerId, { page, limit }),
  })

  return (
    <Card>
      <CardContent className="pt-6">
        {isLoading || !data ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.length === 0 ? (
                  <EmptyTableRow colSpan={6}>No orders yet</EmptyTableRow>
                ) : (
                  data.items.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs">
                        <Link to="/orders/$orderId" params={{ orderId: String(order.id) }} className="hover:underline">
                          {order.orderNumber}
                        </Link>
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

            {data.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3">
                <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {data.page} of {data.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function CustomerCartTab({ customerId }: { customerId: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-cart', customerId],
    queryFn: () => getCustomerCart(customerId),
  })

  if (isLoading || !data) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Loading…</p>
        </CardContent>
      </Card>
    )
  }

  if (!data.updatedAt) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <PackageOpen className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">This customer has never synced a cart.</p>
        </CardContent>
      </Card>
    )
  }

  const subtotal = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base font-medium">
          <span>Current Cart</span>
          <span className="text-xs font-normal text-muted-foreground">Last updated {formatDate(data.updatedAt)}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Cart is empty.</p>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item) => (
                  <TableRow key={item.productId}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {resolveAssetUrl(item.imageUrl) && (
                          <img
                            src={resolveAssetUrl(item.imageUrl)!}
                            alt=""
                            className="h-10 w-10 rounded border object-cover"
                          />
                        )}
                        <div>
                          <p className="font-medium">{item.title}</p>
                          {item.packetSize && <p className="text-xs text-muted-foreground">{item.packetSize}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{formatRupees(item.price)}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">{formatRupees(item.price * item.quantity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-3 flex justify-end border-t pt-3 text-sm font-medium">
              <span>Subtotal: {formatRupees(subtotal)}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function CustomerAddressesTab({ customerId }: { customerId: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-addresses', customerId],
    queryFn: () => listCustomerAddresses(customerId),
  })

  if (isLoading || !data) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Loading…</p>
        </CardContent>
      </Card>
    )
  }

  if (data.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <MapPin className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">This customer hasn't saved any addresses.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {data.map((address) => (
        <Card key={address.id}>
          <CardContent className="pt-6">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-medium">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                {address.label ?? 'Address'}
              </div>
              {address.isDefault && (
                <Badge variant="secondary" className="gap-1">
                  <Star className="h-3 w-3" /> Default
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{address.addressLine}</p>
            <p className="text-sm text-muted-foreground">
              {address.city}, {address.state} {address.pincode}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
