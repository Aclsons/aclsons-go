import { createFileRoute } from '@tanstack/react-router'

import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { ListPageHeader } from '@/components/list-page-header'

export const Route = createFileRoute('/_authenticated/products/history')({
  component: ProductsHistoryPage,
})

function ProductsHistoryPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <BackButton />
      <ListPageHeader title="Product History" description="Every product created, edited, or deleted." />
      <AuditHistory entityType="product" />
    </div>
  )
}
