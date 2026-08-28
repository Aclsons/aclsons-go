import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { me, setInitialPassword } from '@/api/auth'
import { ApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const Route = createFileRoute('/reset-password')({
  beforeLoad: async ({ context }) => {
    let user
    try {
      user = (await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })).user
    } catch {
      throw redirect({ to: '/login' })
    }
    // Nothing to reset — send them into the app instead of showing this page.
    if (!user.mustResetPassword) {
      throw redirect({ to: '/' })
    }
  },
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: ['me'], queryFn: me })
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const mutation = useMutation({
    mutationFn: () => setInitialPassword(newPassword),
    onSuccess: (result) => {
      // Seed the cache with the fresh user (mustResetPassword: false) before
      // navigating — otherwise _authenticated's beforeLoad reads the stale
      // 30s-cached `me` result, still sees mustResetPassword: true, and
      // bounces straight back to this page.
      queryClient.setQueryData(['me'], result)
      toast.success('Password set — welcome in')
      navigate({ to: '/' })
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to set password')
    },
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="overflow-hidden rounded-md border bg-card">
          <div className="border-b p-6">
            <img src="/primary-logo.png" alt="A.C. Lonappan Sons" className="h-auto w-full" />
          </div>

          <div className="p-8">
            <h1 className="mb-1 text-lg font-semibold text-foreground">Set a new password</h1>
            <p className="mb-6 text-sm text-muted-foreground">
              {data?.user.name ? `Welcome, ${data.user.name}. ` : ''}
              Choose a permanent password to replace the temporary one you signed in with.
            </p>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (newPassword.length < 8) {
                  toast.error('Password must be at least 8 characters')
                  return
                }
                if (newPassword !== confirmPassword) {
                  toast.error('Passwords do not match')
                  return
                }
                mutation.mutate()
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={mutation.isPending}>
                {mutation.isPending ? 'Saving…' : 'Set password and continue'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
