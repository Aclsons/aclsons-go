import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { me } from '@/api/auth'
import { ApiError } from '@/api/client'
import { listUsers, updateUserRole } from '@/api/users'
import { ActiveBadge, NotificationsSummary, PermissionsSummary, RoleBadge } from '@/components/badges'
import { Avatar } from '@/components/avatar'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { DetailLink } from '@/components/detail-link'
import { HelpDialog, HelpSection } from '@/components/help-dialog'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { usePagination } from '@/lib/pagination'
import { ROLES, ROLE_DETAILS, ROLE_LABELS, type Role } from '@/types/api'

export const Route = createFileRoute('/_authenticated/users/')({
  beforeLoad: async ({ context }) => {
    const { user } = await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })
    if (user.role !== 'super_admin') {
      throw redirect({ to: '/' })
    }
  },
  component: UsersListPage,
})

function UsersListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: currentUser } = useQuery({ queryKey: ['me'], queryFn: me })
  const { data: users, isLoading } = useQuery({ queryKey: ['users'], queryFn: listUsers })
  const { page, setPage, limit, setLimit, pageItems, total, totalPages } = usePagination(users ?? [])

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) => updateUserRole(id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'admin_user'] })
      toast.success('Role updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update role'),
  })

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="Users"
        description="Manage who has access to the admin panel"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/users/history" />
            <Button onClick={() => navigate({ to: '/users/new' })}>Invite user</Button>
          </div>
        }
      />

      {isLoading || !users ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={setLimit}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>
                    <div className="flex items-center gap-1.5">
                      Role
                      <HelpDialog title="Roles explained" description="What each role can see and do.">
                        {ROLES.map((r) => (
                          <HelpSection key={r} title={ROLE_LABELS[r]} items={ROLE_DETAILS[r].access} />
                        ))}
                      </HelpDialog>
                    </div>
                  </TableHead>
                  <TableHead>Access</TableHead>
                  <TableHead>Alerts</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last sign-in</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 ? (
                  <EmptyTableRow colSpan={7}>No users yet</EmptyTableRow>
                ) : (
                  pageItems.map((u) => {
                const isSelf = u.id === currentUser?.user.id
                return (
                  <TableRow key={u.id}>
                    <TableCell className="py-4 font-medium">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.name} email={u.email} size="sm" />
                        <div className="min-w-0">
                          <p>{u.name}</p>
                          <p className="font-mono text-xs font-normal text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      {isSelf ? (
                        <RoleBadge role={u.role} />
                      ) : (
                        <Select
                          value={u.role}
                          onValueChange={(role) => roleMutation.mutate({ id: u.id, role: role as Role })}
                        >
                          <SelectTrigger className="h-8 w-40 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLES.map((role) => (
                              <SelectItem key={role} value={role}>
                                {ROLE_LABELS[role]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[220px] py-4">
                      <PermissionsSummary role={u.role} permissions={u.permissions} />
                    </TableCell>
                    <TableCell className="max-w-[180px] py-4">
                      <NotificationsSummary notifications={u.notifications} />
                    </TableCell>
                    <TableCell className="py-4">
                      <ActiveBadge active={u.isActive} />
                    </TableCell>
                    <TableCell className="py-4 font-mono text-xs text-muted-foreground">
                      {u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}
                    </TableCell>
                    <TableCell className="py-4 text-right">
                      <DetailLink to="/users/$userId" params={{ userId: String(u.id) }} />
                    </TableCell>
                  </TableRow>
                )
              })
                )}
              </TableBody>
            </Table>
        </ListShell>
      )}
    </div>
  )
}
