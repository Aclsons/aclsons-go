import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { changePassword, me, updateName } from '@/api/auth'
import { ApiError } from '@/api/client'
import { Avatar } from '@/components/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ROLE_LABELS, type Role } from '@/types/api'

export const Route = createFileRoute('/_authenticated/account')({
  component: AccountPage,
})

function AccountPage() {
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: ['me'], queryFn: me })
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [nameEditing, setNameEditing] = useState(false)
  const [nameValue, setNameValue] = useState('')

  useEffect(() => {
    if (data?.user.name) setNameValue(data.user.name)
  }, [data?.user.name])

  const mutation = useMutation({
    mutationFn: () => changePassword(currentPassword, newPassword),
    onSuccess: () => {
      toast.success('Password changed')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to change password'),
  })

  const nameMutation = useMutation({
    mutationFn: () => updateName(nameValue.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['me'] })
      toast.success('Name updated')
      setNameEditing(false)
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update name'),
  })

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Account</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Your profile and password</p>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-sm font-semibold">Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-4 text-sm">
          {data && (
            <div className="flex items-center gap-3 pb-1">
              <Avatar name={data.user.name} email={data.user.email} size="lg" />
              <div>
                <p className="font-medium">{data.user.name}</p>
                <p className="text-xs text-muted-foreground">{ROLE_LABELS[data.user.role as Role] ?? data.user.role}</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Name</span>
            {nameEditing ? (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!nameValue.trim()) {
                    toast.error('Name is required')
                    return
                  }
                  nameMutation.mutate()
                }}
              >
                <Input
                  autoFocus
                  className="h-8 w-48"
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={nameMutation.isPending}>
                  Save
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNameEditing(false)
                    setNameValue(data?.user.name ?? '')
                  }}
                >
                  Cancel
                </Button>
              </form>
            ) : (
              <div className="flex items-center gap-3">
                <span>{data?.user.name}</span>
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline"
                  onClick={() => setNameEditing(true)}
                >
                  Change
                </button>
              </div>
            )}
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Email</span>
            <span className="font-mono text-xs">{data?.user.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Role</span>
            <span>{data ? (ROLE_LABELS[data.user.role as Role] ?? data.user.role) : ''}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-sm font-semibold">Change password</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (newPassword.length < 8) {
                toast.error('New password must be at least 8 characters')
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
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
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
              <Label htmlFor="confirmPassword">Confirm new password</Label>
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
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Change password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
