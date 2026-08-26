import { api } from '@/api/client'
import type { AdminUser } from '@/types/api'

export function login(email: string, password: string) {
  return api.post<{ user: AdminUser }>('/auth/login', { email, password })
}

export function logout() {
  return api.post<{ success: boolean }>('/auth/logout')
}

export function me() {
  return api.get<{ user: AdminUser }>('/auth/me')
}
