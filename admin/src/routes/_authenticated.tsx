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
  Menu,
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
import { PageHeader } from '@/components/breadcrumbs'
import { cn } from '@/lib/utils'
import type { Role } from '@/types/api'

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
}

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['super_admin', 'admin'] },
  { to: '/products', label: 'Products', icon: Package, roles: ['super_admin', 'admin'] },
  { to: '/orders', label: 'Orders', icon: ShoppingCart, roles: ['super_admin', 'admin'] },
  { to: '/customers', label: 'Customers', icon: IdCard, roles: ['super_admin', 'admin'] },
  { to: '/categories', label: 'Categories', icon: Tag, roles: ['super_admin', 'admin'] },
  { to: '/contact', label: 'Contact', icon: Mail, roles: ['super_admin', 'admin'] },
]

const cmsItems: NavItem[] = [
  { to: '/cms/hero', label: 'Hero Slides', icon: Image },
  { to: '/cms/faq', label: 'FAQ', icon: FileQuestion },
  { to: '/cms/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
]

const systemItems: NavItem[] = [{ to: '/users', label: 'Users', icon: Users, roles: ['super_admin'] }]

function visibleTo(items: NavItem[], role: string | undefined) {
  return items.filter((item) => !item.roles || item.roles.includes(role as Role))
}

function AuthenticatedLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    // h-screen + overflow-hidden here (not min-h-screen) is what makes the
    // sidebar stay put — the document itself never scrolls. `main` below is
    // the only scrolling region; list pages fill it exactly (h-full) so
    // their own table area scrolls internally instead, per-page content
    // like forms/dashboard that's taller than the viewport still scrolls
    // normally within `main`.
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card sm:flex">
        <SidebarContent />
      </aside>

      <MobileNav open={mobileNavOpen} onOpenChange={setMobileNavOpen} />

      <div className="flex h-screen flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between border-b bg-card px-4 py-3 sm:hidden">
          <img src="/primary-logo.png" alt="A.C. Lonappan Sons" className="h-9 w-auto" />
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="rounded-md border p-2 text-foreground transition-all duration-150 ease-out hover:bg-secondary active:scale-95"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        <main className="bg-dot-grid flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <div className="mx-auto flex h-full max-w-7xl flex-col">
            <PageHeader />
            <div className="min-h-0 flex-1">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { data } = useQuery({ queryKey: ['me'], queryFn: me })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const role = data?.user.role

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear()
      navigate({ to: '/login' })
    },
  })

  const initial = data?.user.name?.charAt(0).toUpperCase() ?? '?'
  const visibleNav = visibleTo(navItems, role)
  const visibleSystem = visibleTo(systemItems, role)

  return (
    <>
      <div className="border-b px-5 py-5">
        <img src="/primary-logo.png" alt="A.C. Lonappan Sons" className="h-auto w-full" />
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {visibleNav.length > 0 && (
          <div className="space-y-0.5">
            {visibleNav.map((item) => (
              <SidebarLink key={item.to} {...item} onClick={onNavigate} />
            ))}
          </div>
        )}

        <div>
          <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Content
          </div>
          <div className="space-y-0.5">
            {cmsItems.map((item) => (
              <SidebarLink key={item.to} {...item} onClick={onNavigate} />
            ))}
          </div>
        </div>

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
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-xs font-semibold text-accent-foreground transition-transform duration-150 ease-out group-hover:scale-105">
              {initial}
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-medium leading-tight text-foreground">{data?.user.name}</p>
              <p className="truncate text-xs leading-tight text-muted-foreground">{data?.user.role}</p>
            </div>
          </Link>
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

function MobileNav({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 sm:hidden data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-card shadow-xl sm:hidden data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=closed]:duration-200 data-[state=open]:duration-300"
          aria-describedby={undefined}
        >
          <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
          <DialogPrimitive.Close className="absolute right-3 top-3 z-10 rounded-md p-1.5 text-muted-foreground transition-all duration-150 hover:bg-secondary hover:rotate-90">
            <X className="h-4 w-4" />
            <span className="sr-only">Close menu</span>
          </DialogPrimitive.Close>
          <SidebarContent onNavigate={() => onOpenChange(false)} />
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
