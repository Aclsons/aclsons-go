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

export function setInitialPassword(newPassword: string) {
  return api.post<{ user: AdminUser }>('/auth/set-initial-password', { newPassword })
}

export function changePassword(currentPassword: string, newPassword: string) {
  return api.post<{ success: boolean }>('/auth/change-password', { currentPassword, newPassword })
}

export function updateName(name: string) {
  return api.put<{ user: AdminUser }>('/auth/update-name', { name })
}
