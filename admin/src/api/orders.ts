import { api } from '@/api/client'
import type { Order, OrderStatusHistory, Paginated } from '@/types/api'

export interface OrderListParams {
  status?: string
  search?: string
  page?: number
  limit?: number
}

function buildQuery(params: object) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params) as [string, string | number | undefined][]) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function listOrders(params: OrderListParams = {}) {
  return api.get<Paginated<Order>>(`/orders${buildQuery(params)}`)
}

export function getOrder(id: number) {
  return api.get<{ order: Order; history: OrderStatusHistory[] }>(`/orders/${id}`)
}

export function updateOrderStatus(id: number, status: string, notes: string) {
  return api.post<Order>(`/orders/${id}/status`, { status, notes })
}

export function updateOrderNotes(id: number, notes: string) {
  return api.put<Order>(`/orders/${id}/notes`, { notes })
}

export function deleteOrder(id: number) {
  return api.del<{ success: boolean }>(`/orders/${id}`)
}
