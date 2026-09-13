import { createFileRoute } from '@tanstack/react-router'

import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { ListPageHeader } from '@/components/list-page-header'

export const Route = createFileRoute('/_authenticated/cms/faq/history')({
  component: FAQHistoryPage,
})

function FAQHistoryPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <BackButton />
      <ListPageHeader title="FAQ History" description="Every FAQ created, edited, or deleted." />
      <AuditHistory entityType="faq" />
    </div>
  )
}
