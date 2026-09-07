export interface ProductImage {
  id: number
  imageUrl: string
  displayOrder: number
}

export interface Product {
  id: number
  productCode: number
  title: string
  description: string | null
  packetSize: string | null
  price: number // paise
  categoryId: number | null
  categoryName: string | null
  categorySlug: string | null
  displayOrder: number
  active: boolean
  isFeatured: boolean
  featuredOrder: number | null
  /** Alternate search terms (regional names, common misspellings) — never shown on the storefront. */
  searchTags: string | null
  images: ProductImage[]
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: number
  slug: string
  name: string
  description: string | null
  imageUrl: string | null
  displayOrder: number
  isActive: boolean
}

export interface HeroSlide {
  id: number
  title: string | null
  subtitle: string | null
  imageUrl: string | null
  videoUrl: string | null
  mobileVideoUrl: string | null
  linkUrl: string | null
  linkText: string | null
  displayOrder: number
  isActive: boolean
}

export interface FAQ {
  id: number
  question: string
  answer: string
  displayOrder: number
  isActive: boolean
}

export interface Testimonial {
  id: number
  name: string
  content: string | null
  rating: number
  avatarUrl: string | null
  isActive: boolean
  displayOrder: number
}

export interface OrderItem {
  id: number
  productId: number | null
  productTitle: string
  packetSize: string | null
  quantity: number
  price: number // paise
}

export const ORDER_STATUSES = [
  'pending',
  'accepted',
  'ready',
  'completed',
  'rejected',
  'canceled',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type OrderType = 'pickup' | 'delivery'

export interface Order {
  id: number
  orderNumber: string
  orderType: OrderType
  orderStatus: string
  shopperName: string
  phoneNumber: string
  email: string | null
  address: string | null
  city: string | null
  state: string | null
  pincode: string | null
  subtotal: number // paise
  deliveryFee: number // paise
  total: number // paise
  notes: string | null
  adminNotes: string | null
  active: boolean
  orderDate: string
  createdAt: string
  updatedAt: string
  items: OrderItem[]
}

export interface OrderStatusHistory {
  id: number
  fromStatus: string | null
  toStatus: string
  notes: string | null
  createdAt: string
}

export const ROLES = ['super_admin', 'admin', 'editor'] as const
export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  editor: 'Editor',
}

export interface RoleDetail {
  /** One-line summary shown inline, e.g. next to a role picker. */
  summary: string
  /** Fuller breakdown for a help dialog — one bullet per capability. */
  access: string[]
}

export const ROLE_DETAILS: Record<Role, RoleDetail> = {
  super_admin: {
    summary: 'Full access, including inviting and managing other users.',
    access: [
      'Everything Admin and Editor can do',
      'Invite new users and change their roles',
      'Deactivate or reactivate user accounts',
      "At least one active Super Admin is always required — the last one can't be demoted or deactivated",
    ],
  },
  admin: {
    summary: 'Products, orders, categories, CMS content, and the contact inbox.',
    access: [
      'Dashboard, products, and categories',
      'Orders and the contact inbox',
      'CMS content — hero slides, FAQ, and testimonials',
    ],
  },
  editor: {
    summary: 'CMS content only — hero slides, FAQ, and testimonials.',
    access: [
      'Hero slides, FAQ, and testimonials',
      'File uploads for CMS content',
      "Lands on the CMS section after signing in — the dashboard isn't available",
    ],
  },
}

export const FEATURES = ['dashboard', 'products', 'categories', 'orders', 'customers', 'contact', 'cms'] as const
export type Feature = (typeof FEATURES)[number]

export const FEATURE_LABELS: Record<Feature, string> = {
  dashboard: 'Dashboard',
  products: 'Products',
  categories: 'Categories',
  orders: 'Orders',
  customers: 'Customers',
  contact: 'Contact inbox',
  cms: 'CMS content',
}

export type UserPermissions = Record<Feature, boolean>

// Mirrors the backend's roleCeiling (internal/services/permissions.go) — the
// features a role can ever be granted, regardless of per-user overrides.
// Used to decide which toggles the permission editor even shows.
export const ROLE_FEATURE_CEILING: Record<Role, Feature[]> = {
  super_admin: [...FEATURES],
  admin: [...FEATURES],
  editor: ['cms'],
}

export interface NotificationPrefs {
  notifyNewOrder: boolean
  notifyContactSubmission: boolean
  channelEmail: boolean
  channelPhone: boolean
  channelWhatsapp: boolean
  channelTelegram: boolean
}

export interface AdminUser {
  id: number
  email: string
  name: string
  role: string
  avatarUrl: string | null
  mustResetPassword: boolean
  permissions: UserPermissions
}

export interface AdminUserSummary {
  id: number
  email: string
  name: string
  role: string
  isActive: boolean
  lastLoginAt: string | null
  invitedAt: string | null
  createdAt: string
  permissions: UserPermissions
  notifications: NotificationPrefs
}

export interface ContactSubmission {
  id: number
  name: string
  email: string | null
  phone: string | null
  message: string
  isRead: boolean
  createdAt: string
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type CustomerStatus = 'shadow' | 'active'
export type CustomerSort = 'newest' | 'oldest' | 'name-asc' | 'name-desc' | 'orders-desc' | 'spent-desc'

export interface AdminCustomer {
  id: number
  name: string | null
  email: string
  phone: string | null
  status: CustomerStatus
  memberSince: string
  lastLoginAt: string | null
  isActive: boolean
  orderCount: number
  totalSpent: number // paise
}

export interface Address {
  id: number
  label: string | null
  addressLine: string
  city: string
  state: string
  pincode: string
  isDefault: boolean
}

export interface CartItem {
  productId: number
  title: string
  packetSize: string | null
  imageUrl: string | null
  price: number // paise
  quantity: number
}

export interface Cart {
  updatedAt: string | null
  items: CartItem[]
}

export type AuditEntityType =
  | 'product'
  | 'category'
  | 'hero_slide'
  | 'faq'
  | 'testimonial'
  | 'order'
  | 'admin_user'
  | 'customer'
export type AuditAction = 'create' | 'update' | 'delete'

export interface AuditFieldChange {
  from: unknown
  to: unknown
}

export interface AuditLogEntry {
  id: number
  entityType: AuditEntityType
  entityId: number
  entityLabel: string
  action: AuditAction
  changes: Record<string, AuditFieldChange> | null
  actorName: string
  actorEmail: string | null
  createdAt: string
}

export interface DashboardStats {
  totalOrdersToday: number
  totalOrdersWeek: number
  totalOrdersMonth: number
  revenueToday: number // paise
  revenueWeek: number // paise
  revenueMonth: number // paise
  pendingOrders: number
  activeProducts: number
}

export interface LatestOrder {
  id: number
  orderNumber: string
  orderType: OrderType
  orderStatus: string
  shopperName: string
  total: number // paise
  createdAt: string
}

export interface TopProduct {
  productId: number
  productCode: number
  title: string
  totalQuantity: number
  orderCount: number
  totalRevenue: number // paise
  imageUrl: string
}

export interface DashboardResponse {
  stats: DashboardStats
  latestOrders: LatestOrder[]
  topProducts: TopProduct[]
}
