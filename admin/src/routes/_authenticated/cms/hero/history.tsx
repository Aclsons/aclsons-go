import { createFileRoute } from '@tanstack/react-router'

import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { ListPageHeader } from '@/components/list-page-header'

export const Route = createFileRoute('/_authenticated/cms/hero/history')({
  component: HeroHistoryPage,
})

function HeroHistoryPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <BackButton />
      <ListPageHeader title="Hero Slide History" description="Every hero slide created, edited, or deleted." />
      <AuditHistory entityType="hero_slide" />
    </div>
  )
}
