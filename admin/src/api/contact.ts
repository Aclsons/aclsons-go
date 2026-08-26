import { api } from '@/api/client'
import type { ContactSubmission } from '@/types/api'

export function listContactSubmissions() {
  return api.get<ContactSubmission[]>('/contact-submissions')
}

export function markContactRead(id: number) {
  return api.put<{ success: boolean }>(`/contact-submissions/${id}/read`)
}
