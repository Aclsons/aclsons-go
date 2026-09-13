import { createFileRoute, redirect } from '@tanstack/react-router'

import { me } from '@/api/auth'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { ListPageHeader } from '@/components/list-page-header'

export const Route = createFileRoute('/_authenticated/users/history')({
  beforeLoad: async ({ context }) => {
    const { user } = await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })
    if (user.role !== 'super_admin') {
      throw redirect({ to: '/' })
    }
  },
  component: UsersHistoryPage,
})

function UsersHistoryPage() {
  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <BackButton />
      <ListPageHeader title="User History" description="Invites, role changes, and activation status across every account." />
      <AuditHistory entityType="admin_user" />
    </div>
  )
}
