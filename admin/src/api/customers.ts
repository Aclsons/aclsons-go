import { api } from '@/api/client'
import type { Address, AdminCustomer, Cart, CustomerSort, Order, Paginated } from '@/types/api'

export interface CustomerListParams {
  search?: string
  sort?: CustomerSort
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

export function listCustomers(params: CustomerListParams = {}) {
  return api.get<Paginated<AdminCustomer>>(`/customers${buildQuery(params)}`)
}

export function getCustomer(id: number) {
  return api.get<{ customer: AdminCustomer }>(`/customers/${id}`)
}

export function listCustomerOrders(id: number, params: { page?: number; limit?: number } = {}) {
  return api.get<Paginated<Order>>(`/customers/${id}/orders${buildQuery(params)}`)
}

export function getCustomerCart(id: number) {
  return api.get<Cart>(`/customers/${id}/cart`)
}

export function listCustomerAddresses(id: number) {
  return api.get<Address[]>(`/customers/${id}/addresses`)
}
