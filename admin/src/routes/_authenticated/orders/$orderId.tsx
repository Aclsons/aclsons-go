import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { ApiError } from '@/api/client'
import { getOrder, updateOrderNotes, updateOrderStatus } from '@/api/orders'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { OrderStatusBadge, OrderTypeBadge } from '@/components/badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, formatRupees } from '@/lib/format'
import type { OrderType } from '@/types/api'

export const Route = createFileRoute('/_authenticated/orders/$orderId')({
  component: OrderDetailPage,
})

const STATUS_OPTIONS: Record<OrderType, string[]> = {
  delivery: ['pending', 'accepted', 'completed', 'rejected', 'canceled'],
  pickup: ['pending', 'ready', 'completed', 'canceled'],
}

function OrderDetailPage() {
  const { orderId } = Route.useParams()
  const id = Number(orderId)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id) })

  const [status, setStatus] = useState('')
  const [statusNotes, setStatusNotes] = useState('')
  const [adminNotes, setAdminNotes] = useState('')

  useEffect(() => {
    if (data) {
      setStatus(data.order.orderStatus)
      setAdminNotes(data.order.adminNotes ?? '')
    }
  }, [data])

  const statusMutation = useMutation({
    mutationFn: () => updateOrderStatus(id, status, statusNotes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] })
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'order'] })
      setStatusNotes('')
      toast.success('Order status updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update status'),
  })

  const notesMutation = useMutation({
    mutationFn: () => updateOrderNotes(id, adminNotes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'order'] })
      toast.success('Notes saved')
    },
    onError: () => toast.error('Failed to save notes'),
  })

  if (isLoading || !data) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  const { order, history } = data

  return (
    <div className="space-y-6">
      <BackButton />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-xl font-semibold">{order.orderNumber}</h1>
        <OrderTypeBadge type={order.orderType} />
        <OrderStatusBadge status={order.orderStatus} />
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-medium">{order.shopperName}</p>
              <p className="text-muted-foreground">{order.phoneNumber}</p>
              {order.email && <p className="text-muted-foreground">{order.email}</p>}
              {order.orderType === 'delivery' && (
                <p className="text-muted-foreground">
                  {order.address}, {order.city}, {order.state} — {order.pincode}
                </p>
              )}
              {order.notes && <p className="mt-2 text-muted-foreground">Note: {order.notes}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <span>
                    {item.productTitle}
                    {item.packetSize && <span className="text-muted-foreground"> ({item.packetSize})</span>}
                    <span className="text-muted-foreground"> × {item.quantity}</span>
                  </span>
                  <span className="text-right">
                    {formatRupees(item.price * item.quantity)}
                    {item.quantity > 1 && (
                      <span className="block text-xs font-normal text-muted-foreground">
                        {formatRupees(item.price)} each
                      </span>
                    )}
                  </span>
                </div>
              ))}
              <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatRupees(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery Fee</span>
                  <span>{order.deliveryFee > 0 ? formatRupees(order.deliveryFee) : 'Free'}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Total</span>
                  <span>{formatRupees(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Admin Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} rows={3} />
              <Button size="sm" disabled={notesMutation.isPending} onClick={() => notesMutation.mutate()}>
                {notesMutation.isPending ? 'Saving…' : 'Save Notes'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Update Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS[order.orderType].map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Textarea
                placeholder="Notes (optional)"
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                rows={2}
              />
              <Button
                className="w-full"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate()}
              >
                {statusMutation.isPending ? 'Updating…' : 'Update Status'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status History</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 border-l pl-4 text-sm">
                {history.map((h) => (
                  <li key={h.id}>
                    <p className="font-medium">
                      {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : `Order placed (${h.toStatus})`}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDate(h.createdAt)}</p>
                    {h.notes && <p className="text-xs text-muted-foreground">{h.notes}</p>}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
        </TabsContent>

        <TabsContent value="history">
          <AuditHistory entityType="order" entityId={id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
