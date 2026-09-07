import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { me } from '@/api/auth'
import { ApiError } from '@/api/client'
import { inviteUser } from '@/api/users'
import { BackButton } from '@/components/back-button'
import { HelpDialog, HelpSection } from '@/components/help-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ROLES, ROLE_DETAILS, ROLE_LABELS, type Role } from '@/types/api'

export const Route = createFileRoute('/_authenticated/users/new')({
  beforeLoad: async ({ context }) => {
    const { user } = await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })
    if (user.role !== 'super_admin') {
      throw redirect({ to: '/' })
    }
  },
  component: InviteUserPage,
})

function InviteUserPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('admin')

  const mutation = useMutation({
    mutationFn: () => inviteUser({ email, name, role }),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'admin_user'] })
      toast.success(`Invite sent to ${user.email}`)
      navigate({ to: '/users' })
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to send invite'),
  })

  return (
    <div className="space-y-4">
      <BackButton />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Invite user</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          They'll get an email with a temporary password and have to set a new one on first sign-in.
        </p>
      </div>

      <form
        className="max-w-xl space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="name">Name *</Label>
          <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label>Role</Label>
            <HelpDialog title="Roles explained" description="What each role can see and do.">
              {ROLES.map((r) => (
                <HelpSection key={r} title={ROLE_LABELS[r]} items={ROLE_DETAILS[r].access} />
              ))}
            </HelpDialog>
          </div>
          <Select value={role} onValueChange={(v) => setRole(v as Role)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABELS[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{ROLE_DETAILS[role].summary}</p>
        </div>

        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Sending invite…' : 'Send invite'}
        </Button>
      </form>
    </div>
  )
}
