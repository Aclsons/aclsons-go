import { api } from '@/api/client'
import type { Paginated, Product } from '@/types/api'

export type ProductSort = 'newest' | 'oldest' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc'

export interface ProductListParams {
  search?: string
  categoryId?: number
  active?: boolean
  sort?: ProductSort
  page?: number
  limit?: number
}

export interface ProductInput {
  title: string
  description: string
  packetSize: string
  price: number // paise
  categoryId: number
  active: boolean
  isFeatured: boolean
  searchTags: string
}

function buildQuery(params: object) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params) as [string, string | number | boolean | undefined][]) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

export function listProducts(params: ProductListParams = {}) {
  return api.get<Paginated<Product>>(`/products${buildQuery(params)}`)
}

export function getProduct(id: number) {
  return api.get<Product>(`/products/${id}`)
}

export function createProduct(input: ProductInput) {
  return api.post<Product>('/products', input)
}

export function updateProduct(id: number, input: ProductInput) {
  return api.put<Product>(`/products/${id}`, input)
}

export function deleteProduct(id: number) {
  return api.del<{ success: boolean }>(`/products/${id}`)
}

export function toggleFeatured(id: number) {
  return api.post<Product>(`/products/${id}/toggle-featured`)
}

export function addProductImage(id: number, imageUrl: string) {
  return api.post<Product>(`/products/${id}/images`, { imageUrl })
}

export function deleteProductImage(productId: number, imageId: number) {
  return api.del<Product>(`/products/${productId}/images/${imageId}`)
}

export function reorderProductImages(id: number, order: { id: number; displayOrder: number }[]) {
  return api.put<Product>(`/products/${id}/images/reorder`, { order })
}
