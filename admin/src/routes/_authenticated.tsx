import * as DialogPrimitive from '@radix-ui/react-dialog'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import {
  ArrowUpRight,
  FileQuestion,
  IdCard,
  Image,
  LayoutDashboard,
  LogOut,
  Mail,
  MoreHorizontal,
  MessageSquareQuote,
  Package,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { useState } from 'react'
import { logout, me } from '@/api/auth'
import { Avatar } from '@/components/avatar'
import { ThemeToggle } from '@/components/theme-toggle'
import { PageHeader } from '@/components/breadcrumbs'
import { cn } from '@/lib/utils'
import type { Feature, Role, UserPermissions } from '@/types/api'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    let user
    try {
      user = (await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })).user
    } catch {
      throw redirect({ to: '/login' })
    }
    if (user.mustResetPassword) {
      throw redirect({ to: '/reset-password' })
    }
  },
  component: AuthenticatedLayout,
})

interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  roles?: Role[] // omit to show for every role
  feature?: Feature // omit if this item has no per-user permission gate
}

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'admin'], feature: 'dashboard' },
  { to: '/products', label: 'Products', icon: Package, roles: ['super_admin', 'admin'], feature: 'products' },
  { to: '/orders', label: 'Orders', icon: ShoppingCart, roles: ['super_admin', 'admin'], feature: 'orders' },
  { to: '/customers', label: 'Customers', icon: IdCard, roles: ['super_admin', 'admin'], feature: 'customers' },
  { to: '/categories', label: 'Categories', icon: Tag, roles: ['super_admin', 'admin'], feature: 'categories' },
  { to: '/contact', label: 'Contact', icon: Mail, roles: ['super_admin', 'admin'], feature: 'contact' },
]

const cmsItems: NavItem[] = [
  { to: '/cms/hero', label: 'Hero Slides', icon: Image, feature: 'cms' },
  { to: '/cms/faq', label: 'FAQ', icon: FileQuestion, feature: 'cms' },
  { to: '/cms/testimonials', label: 'Testimonials', icon: MessageSquareQuote, feature: 'cms' },
]

const systemItems: NavItem[] = [{ to: '/users', label: 'Users', icon: Users, roles: ['super_admin'] }]

// Dashboard modules render based on both the logged-in user's role (the
// broad tier check, unchanged) and their per-user feature permissions (a
// narrower, admin-configurable override — see PermissionsSummary/the
// user detail page) — an item needs both to show up.
function visibleTo(items: NavItem[], role: string | undefined, permissions: UserPermissions | undefined) {
  return items.filter(
    (item) =>
      (!item.roles || item.roles.includes(role as Role)) && (!item.feature || !permissions || permissions[item.feature]),
  )
}

// The 3 tabs shown directly in the bottom bar, per role — editors live in
// CMS day-to-day (their landing page is /cms/hero, not the dashboard, which
// 403s for them), so their primary tabs are CMS pages instead of navItems.
// Everything else that role can reach (including these 3 again, for a full
// picture) sits behind the "More" sheet — see MoreSheet below.
function primaryTabsFor(role: string | undefined, permissions: UserPermissions | undefined) {
  const items = role === 'editor' ? visibleTo(cmsItems, role, permissions) : visibleTo(navItems, role, permissions)
  return items.slice(0, 3)
}

function AuthenticatedLayout() {
  const [moreOpen, setMoreOpen] = useState(false)

  return (
    // h-dvh (not h-screen/100vh) + overflow-hidden here is what makes the
    // sidebar stay put — the document itself never scrolls. `main` below is
    // the only scrolling region; list pages fill it exactly (h-full) so
    // their own table area scrolls internally instead, per-page content
    // like forms/dashboard that's taller than the viewport still scrolls
    // normally within `main`. dvh over vh matters specifically on mobile:
    // 100vh is measured against the layout viewport, which stays tall even
    // when the browser's address bar is showing and shrinking the actually
    // visible area — that mismatch is what let the fixed bottom tab bar
    // sit lower than main's reserved padding accounted for, hiding content
    // behind it. dvh tracks the real visible viewport as the address bar
    // shows/hides, so the two stay in sync.
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card sm:flex">
        <SidebarContent />
      </aside>

      <div className="flex h-dvh flex-1 flex-col overflow-hidden">
        {/* No separate mobile header bar — primary nav lives in the bottom
            tab bar and the logo/full nav lives in the More sheet, so every
            page's own title (ListPageHeader) is the first thing on screen,
            maximizing the scrollable area above the fold. */}
        {/* overflow-x-hidden is a safety net: a min-w-0 chain (ListShell,
            Dashboard's cards, etc.) contains wide tables so they scroll
            within themselves, but this guarantees the page itself can never
            drift sideways even if some future page misses that. */}
        <main className="bg-dot-grid flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 pb-[calc(4.5rem_+_env(safe-area-inset-bottom))] sm:px-6 sm:py-8 sm:pb-8 lg:px-10">
          <div className="mx-auto flex h-full min-w-0 max-w-7xl flex-col">
            <PageHeader />
            <div className="min-h-0 min-w-0 flex-1">
              <Outlet />
              {/* Bottom-tab-bar clearance for plain-content pages (Dashboard,
                  order/product/user detail, forms) — main's own pb-[...]
                  above only reserves real space for pages that fill this
                  flex-1 box exactly via their own h-full (list pages, whose
                  ListShell handles internal scrolling). A page that instead
                  renders natural-height block content taller than this box
                  (overflow:visible, no internal scroll of its own) just
                  bleeds into that reserved padding invisibly — its overflow
                  never exceeds main's own total height, so main never
                  detects it needs to scroll, and the last bit of content
                  ends up sitting behind the tab bar. A trailing spacer in
                  normal flow doesn't have that ambiguity: once it pushes
                  the true content height past main's total box, the
                  overflow is real and main scrolls to reveal it. Harmless
                  for list pages too — verified it doesn't change their
                  already-correct internal-scroll sizing. */}
              <div className="h-[calc(4.5rem_+_env(safe-area-inset-bottom))] shrink-0 sm:hidden" aria-hidden="true" />
            </div>
          </div>
        </main>
      </div>

      <BottomTabBar onMoreClick={() => setMoreOpen(true)} />
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} />
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useQuery({ queryKey: ['me'], queryFn: me })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const role = data?.user.role
  const permissions = data?.user.permissions

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear()
      navigate({ to: '/login' })
    },
  })

  const visibleNav = visibleTo(navItems, role, permissions)
  const visibleCms = visibleTo(cmsItems, role, permissions)
  const visibleSystem = visibleTo(systemItems, role, permissions)

  return (
    <>
      <div className="border-b px-5 py-5">
        {/* The source logo has its own white backing plate baked in (it's a
            scanned letterhead mark) — on the light theme that vanishes into
            the sidebar's own white background, but on dark it would sit as
            a stark, unstyled rectangle. Giving it an explicit white card
            here makes that look like a deliberate logo plate in both
            themes instead of an accidental gap in only one of them. */}
        <div className="mx-auto w-3/4 rounded-lg bg-white p-2 shadow-sm">
          <img src="/primary-logo.png" alt="A.C. Lonappan Sons" className="h-auto w-full" />
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {visibleNav.length > 0 && (
          <div className="space-y-0.5">
            {visibleNav.map((item) => (
              <SidebarLink key={item.to} {...item} onClick={onNavigate} />
            ))}
          </div>
        )}

        {visibleCms.length > 0 && (
          <div>
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Content
            </div>
            <div className="space-y-0.5">
              {visibleCms.map((item) => (
                <SidebarLink key={item.to} {...item} onClick={onNavigate} />
              ))}
            </div>
          </div>
        )}

        {visibleSystem.length > 0 && (
          <div>
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              System
            </div>
            <div className="space-y-0.5">
              {visibleSystem.map((item) => (
                <SidebarLink key={item.to} {...item} onClick={onNavigate} />
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className="space-y-3 border-t px-3 py-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="group flex items-center justify-between rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
        >
          <span>View storefront</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>

        <div className="flex items-center gap-2.5 rounded-md px-3 py-2">
          <Link
            to="/account"
            onClick={onNavigate}
            className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-md transition-opacity duration-150 hover:opacity-80"
          >
            {data?.user.email && (
              <Avatar
                name={data.user.name}
                email={data.user.email}
                size="sm"
                className="transition-transform duration-150 ease-out group-hover:scale-105"
              />
            )}
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-medium leading-tight text-foreground">{data?.user.name}</p>
              <p className="truncate text-xs leading-tight text-muted-foreground">{data?.user.role}</p>
            </div>
          </Link>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => logoutMutation.mutate()}
            className="group shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground active:scale-95"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </>
  )
}

/** Fixed app-style bottom tab bar shown on mobile only — replaces the old
 * hamburger + slide-in drawer. Bottom bars beat hamburgers for reachability
 * and feature discovery at 5 or fewer destinations (thumb-reachable,
 * permanently visible), which is why primary nav lives here now and
 * everything else sits behind "More". */
function BottomTabBar({ onMoreClick }: { onMoreClick: () => void }) {
  const { data } = useQuery({ queryKey: ['me'], queryFn: me })
  const role = data?.user.role
  const permissions = data?.user.permissions
  const primary = primaryTabsFor(role, permissions)

  if (primary.length === 0) return null

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card sm:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {primary.map((item) => (
        <TabLink key={item.to} {...item} />
      ))}
      <button
        type="button"
        onClick={onMoreClick}
        className="flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 text-muted-foreground active:bg-secondary"
      >
        <MoreHorizontal className="h-5 w-5" />
        <span className="text-[11px] font-medium">More</span>
      </button>
    </nav>
  )
}

function TabLink({ to, label, icon: Icon }: NavItem) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: to === '/' }}
      className="flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 text-muted-foreground active:bg-secondary"
      activeProps={{ className: 'text-primary' }}
    >
      <Icon className="h-5 w-5" />
      <span className="text-[11px] font-medium">{label}</span>
    </Link>
  )
}

/** Bottom sheet holding everything that doesn't fit in the tab bar — the
 * rest of nav, the logo, account, and sign out. Reuses SidebarContent
 * as-is (same content the desktop sidebar shows) rather than a second,
 * hand-maintained nav list. */
function MoreSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 sm:hidden data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-2xl bg-card shadow-xl sm:hidden data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          aria-describedby={undefined}
        >
          <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
          <DialogPrimitive.Close className="absolute right-3 top-3 z-10 rounded-md p-1.5 text-muted-foreground transition-all duration-150 hover:bg-secondary hover:rotate-90">
            <X className="h-4 w-4" />
            <span className="sr-only">Close menu</span>
          </DialogPrimitive.Close>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <SidebarContent onNavigate={() => onOpenChange(false)} />
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

function SidebarLink({
  to,
  label,
  icon: Icon,
  onClick,
}: {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  onClick?: () => void
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      activeOptions={{ exact: to === '/' }}
      className={cn(
        'group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground',
      )}
      activeProps={{
        className: 'bg-accent font-medium text-accent-foreground hover:bg-accent hover:text-accent-foreground',
      }}
    >
      <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover:scale-110 group-hover:translate-x-0.5" />
      {label}
    </Link>
  )
}
