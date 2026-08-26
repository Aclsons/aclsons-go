import { api } from '@/api/client'
import type { DashboardResponse } from '@/types/api'

export function getDashboard() {
  return api.get<DashboardResponse>('/dashboard')
}
