import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import {
  FileQuestion,
  Home,
  Image,
  LayoutDashboard,
  Mail,
  MessageSquareQuote,
  Package,
  ShoppingCart,
  Tag,
} from 'lucide-react'
import type { ComponentType } from 'react'
import { logout, me } from '@/api/auth'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData({ queryKey: ['me'], queryFn: me })
    } catch {
      throw redirect({ to: '/login' })
    }
  },
  component: AuthenticatedLayout,
})

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/categories', label: 'Categories', icon: Tag },
]

const cmsItems = [
  { to: '/cms/hero', label: 'Hero Slides', icon: Image },
  { to: '/cms/faq', label: 'FAQ', icon: FileQuestion },
  { to: '/cms/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
]

function AuthenticatedLayout() {
  const { data } = useQuery({ queryKey: ['me'], queryFn: me })
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear()
      navigate({ to: '/login' })
    },
  })

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-56 shrink-0 border-r bg-card sm:flex sm:flex-col">
        <div className="border-b px-4 py-4">
          <Link to="/" className="font-semibold">
            ACL Admin
          </Link>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => (
            <SidebarLink key={item.to} {...item} />
          ))}
          <div className="px-3 pb-1 pt-4 text-xs font-medium uppercase text-muted-foreground">CMS</div>
          {cmsItems.map((item) => (
            <SidebarLink key={item.to} {...item} />
          ))}
          <SidebarLink to="/contact" label="Contact" icon={Mail} />
        </nav>
        <div className="border-t p-3">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent"
          >
            <Home className="h-4 w-4" />
            View Storefront
          </a>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-card px-6 py-3">
          <div />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{data?.user.name}</span>
            <Button variant="outline" size="sm" onClick={() => logoutMutation.mutate()}>
              Logout
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function SidebarLink({
  to,
  label,
  icon: Icon,
}: {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact: to === '/' }}
      className={cn('flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent')}
      activeProps={{ className: 'bg-accent font-medium text-accent-foreground' }}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  )
}
