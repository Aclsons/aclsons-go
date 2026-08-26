import { api } from '@/api/client'
import type { Category } from '@/types/api'

export interface CategoryInput {
  name: string
  description: string
  imageUrl: string
  isActive: boolean
}

export function listCategories() {
  return api.get<Category[]>('/categories')
}

export function getCategory(id: number) {
  return api.get<Category>(`/categories/${id}`)
}

export function createCategory(input: CategoryInput) {
  return api.post<Category>('/categories', input)
}

export function updateCategory(id: number, input: CategoryInput) {
  return api.put<Category>(`/categories/${id}`, input)
}

export function deleteCategory(id: number) {
  return api.del<{ success: boolean }>(`/categories/${id}`)
}

export function updateCategoryOrder(id: number, order: number) {
  return api.put<{ success: boolean }>(`/categories/${id}/order`, { order })
}
