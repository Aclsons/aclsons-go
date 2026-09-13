import { createFileRoute } from '@tanstack/react-router'

import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { ListPageHeader } from '@/components/list-page-header'

export const Route = createFileRoute('/_authenticated/cms/testimonials/history')({
  component: TestimonialsHistoryPage,
})

function TestimonialsHistoryPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <BackButton />
      <ListPageHeader title="Testimonial History" description="Every testimonial created, edited, or deleted." />
      <AuditHistory entityType="testimonial" />
    </div>
  )
}
