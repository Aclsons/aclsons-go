import { createFileRoute } from '@tanstack/react-router'

import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { ListPageHeader } from '@/components/list-page-header'

export const Route = createFileRoute('/_authenticated/orders/history')({
  component: OrdersHistoryPage,
})

function OrdersHistoryPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <BackButton />
      <ListPageHeader title="Order History" description="Status changes and note edits across every order." />
      <AuditHistory entityType="order" />
    </div>
  )
}
