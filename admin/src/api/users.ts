import { api } from '@/api/client'
import type { AdminUserSummary, NotificationPrefs, Role, UserPermissions } from '@/types/api'

export interface InviteUserInput {
  email: string
  name: string
  role: Role
}

export function listUsers() {
  return api.get<AdminUserSummary[]>('/users')
}

export function getUser(id: number) {
  return api.get<AdminUserSummary>(`/users/${id}`)
}

export function inviteUser(input: InviteUserInput) {
  return api.post<AdminUserSummary>('/users/invite', input)
}

export function updateUserRole(id: number, role: Role) {
  return api.put<AdminUserSummary>(`/users/${id}/role`, { role })
}

export function deactivateUser(id: number) {
  return api.post<AdminUserSummary>(`/users/${id}/deactivate`)
}

export function reactivateUser(id: number) {
  return api.post<AdminUserSummary>(`/users/${id}/reactivate`)
}

export function updateUserPermissions(id: number, permissions: UserPermissions) {
  return api.put<AdminUserSummary>(`/users/${id}/permissions`, permissions)
}

export function updateUserNotifications(id: number, notifications: NotificationPrefs) {
  return api.put<AdminUserSummary>(`/users/${id}/notifications`, notifications)
}
