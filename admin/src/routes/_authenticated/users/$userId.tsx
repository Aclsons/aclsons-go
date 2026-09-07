import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { Mail, MessageCircle, Phone, Send, UserCheck, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { me } from '@/api/auth'
import { ApiError } from '@/api/client'
import {
  deactivateUser,
  getUser,
  reactivateUser,
  updateUserNotifications,
  updateUserPermissions,
  updateUserRole,
} from '@/api/users'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { Avatar } from '@/components/avatar'
import { ActiveBadge, RoleBadge } from '@/components/badges'
import { BackButton } from '@/components/back-button'
import { Button } from '@/components/ui/button'
import { FormSection, ToggleRow } from '@/components/form-section'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDate } from '@/lib/format'
import {
  FEATURES,
  FEATURE_LABELS,
  ROLES,
  ROLE_FEATURE_CEILING,
  ROLE_LABELS,
  type NotificationPrefs,
  type Role,
  type UserPermissions,
} from '@/types/api'

export const Route = createFileRoute('/_authenticated/users/$userId')({
  beforeLoad: async ({ context }) => {
    const { user } = await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })
    if (user.role !== 'super_admin') {
      throw redirect({ to: '/' })
    }
  },
  component: UserDetailPage,
})

function UserDetailPage() {
  const { userId } = Route.useParams()
  const id = Number(userId)
  const queryClient = useQueryClient()
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  const { data: currentUser } = useQuery({ queryKey: ['me'], queryFn: me })
  const { data: user, isLoading } = useQuery({ queryKey: ['users', id], queryFn: () => getUser(id) })

  const [permissions, setPermissions] = useState<UserPermissions | null>(null)
  const [notifications, setNotifications] = useState<NotificationPrefs | null>(null)

  useEffect(() => {
    if (user) {
      setPermissions(user.permissions)
      setNotifications(user.notifications)
    }
  }, [user])

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['users'] })
    queryClient.invalidateQueries({ queryKey: ['users', id] })
    queryClient.invalidateQueries({ queryKey: ['audit', 'admin_user'] })
  }

  const roleMutation = useMutation({
    mutationFn: (role: Role) => updateUserRole(id, role),
    onSuccess: () => {
      invalidate()
      toast.success('Role updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update role'),
  })

  const deactivateMutation = useMutation({
    mutationFn: () => deactivateUser(id),
    onSuccess: () => {
      invalidate()
      toast.success('User deactivated')
      setConfirmDeactivate(false)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to deactivate user')
      setConfirmDeactivate(false)
    },
  })

  const reactivateMutation = useMutation({
    mutationFn: () => reactivateUser(id),
    onSuccess: () => {
      invalidate()
      toast.success('User reactivated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to reactivate user'),
  })

  const permissionsMutation = useMutation({
    mutationFn: (p: UserPermissions) => updateUserPermissions(id, p),
    onSuccess: () => {
      invalidate()
      toast.success('Feature access updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update feature access'),
  })

  const notificationsMutation = useMutation({
    mutationFn: (p: NotificationPrefs) => updateUserNotifications(id, p),
    onSuccess: () => {
      invalidate()
      toast.success('Notification settings updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update notification settings'),
  })

  if (isLoading || !user || !permissions || !notifications) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  const isSelf = user.id === currentUser?.user.id
  const isSuperAdmin = user.role === 'super_admin'
  const availableFeatures = ROLE_FEATURE_CEILING[user.role as keyof typeof ROLE_FEATURE_CEILING] ?? FEATURES

  return (
    <div className="space-y-6">
      <BackButton />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name={user.name} email={user.email} size="lg" />
          <h1 className="text-xl font-semibold">{user.name}</h1>
          {isSelf ? (
            <RoleBadge role={user.role} />
          ) : (
            <Select value={user.role} onValueChange={(role) => roleMutation.mutate(role as Role)}>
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
          <ActiveBadge active={user.isActive} />
        </div>

        {!isSelf &&
          (user.isActive ? (
            <Button variant="destructive" onClick={() => setConfirmDeactivate(true)}>
              <UserX className="h-4 w-4" />
              Deactivate
            </Button>
          ) : (
            <Button
              className="bg-green-600 text-white hover:bg-green-700"
              disabled={reactivateMutation.isPending}
              onClick={() => reactivateMutation.mutate()}
            >
              <UserCheck className="h-4 w-4" />
              {reactivateMutation.isPending ? 'Reactivating…' : 'Reactivate'}
            </Button>
          ))}
      </div>

      <Card>
        <CardContent className="grid grid-cols-2 gap-4 pt-6 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-muted-foreground">Email</p>
            <p className="font-medium">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Invited</p>
            <p className="font-medium">{user.invitedAt ? formatDate(user.invitedAt) : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Last Sign-in</p>
            <p className="font-medium">{user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Never'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Member Since</p>
            <p className="font-medium">{formatDate(user.createdAt)}</p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="access">
        <TabsList>
          <TabsTrigger value="access">Access & Alerts</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="access" className="space-y-6">
          <FormSection
            title="Feature access"
            description={
              isSuperAdmin
                ? 'Super admins always have full access to every feature and can’t be restricted.'
                : `Turn off anything ${user.name} shouldn't be able to reach. Role still sets the ceiling — an ${user.role} can only ever have access to what's listed below.`
            }
            footer={
              !isSuperAdmin && (
                <Button
                  type="button"
                  disabled={permissionsMutation.isPending}
                  onClick={() => permissionsMutation.mutate(permissions)}
                >
                  {permissionsMutation.isPending ? 'Saving…' : 'Save access'}
                </Button>
              )
            }
          >
            {availableFeatures.map((feature, i) => (
              <div key={feature}>
                <ToggleRow
                  label={FEATURE_LABELS[feature]}
                  disabled={isSuperAdmin}
                  checked={isSuperAdmin ? true : permissions[feature]}
                  onCheckedChange={(checked) => setPermissions({ ...permissions, [feature]: checked })}
                />
                {i < availableFeatures.length - 1 && <div className="mt-5 border-t" />}
              </div>
            ))}
          </FormSection>

          <FormSection
            title="Notifications"
            description={`Choose what ${user.name} gets alerted about, and how.`}
            footer={
              <Button
                type="button"
                disabled={notificationsMutation.isPending}
                onClick={() => notificationsMutation.mutate(notifications)}
              >
                {notificationsMutation.isPending ? 'Saving…' : 'Save notifications'}
              </Button>
            }
          >
            <ToggleRow
              label="New orders"
              description="Get notified whenever a customer places an order"
              checked={notifications.notifyNewOrder}
              onCheckedChange={(checked) => setNotifications({ ...notifications, notifyNewOrder: checked })}
            />
            <div className="border-t" />
            <ToggleRow
              label="Contact form submissions"
              description="Get notified whenever someone submits the contact form"
              checked={notifications.notifyContactSubmission}
              onCheckedChange={(checked) => setNotifications({ ...notifications, notifyContactSubmission: checked })}
            />

            <div className="border-t pt-5">
              <p className="mb-3 text-sm font-medium text-foreground">Channels</p>
              <div className="space-y-4">
                <ToggleRow
                  label="Email"
                  icon={Mail}
                  checked={notifications.channelEmail}
                  onCheckedChange={(checked) => setNotifications({ ...notifications, channelEmail: checked })}
                />
                <ToggleRow
                  label="Phone (SMS)"
                  description="Coming soon"
                  icon={Phone}
                  disabled
                  checked={false}
                  onCheckedChange={() => {}}
                />
                <ToggleRow
                  label="WhatsApp"
                  description="Coming soon"
                  icon={MessageCircle}
                  disabled
                  checked={false}
                  onCheckedChange={() => {}}
                />
                <ToggleRow
                  label="Telegram"
                  description="Coming soon"
                  icon={Send}
                  disabled
                  checked={false}
                  onCheckedChange={() => {}}
                />
              </div>
            </div>
          </FormSection>
        </TabsContent>

        <TabsContent value="activity">
          <AuditHistory entityType="admin_user" entityId={id} />
        </TabsContent>
      </Tabs>

      <AlertDialog open={confirmDeactivate} onOpenChange={setConfirmDeactivate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {user.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They'll immediately lose access to the admin panel. You can reactivate them at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deactivateMutation.mutate()}>Deactivate</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
