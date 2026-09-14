// API client for our Go backend (internal/handlers/api). Response shapes here
// are clean camelCase (see internal/handlers/api/dto/dto.go) — this file's job
// is mapping them into the FrontendProduct/etc shapes the UI components expect
// (ported from a reference storefront that was built against a different backend).
const API_BASE_URL = import.meta.env.PUBLIC_API_URL || 'http://localhost:8080';

// Our Go API's product shape (internal/handlers/api/dto.Product)
interface GoProduct {
  id: number;
  productCode: number;
  title: string;
  description: string | null;
  packetSize: string | null;
  price: number; // paise
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  displayOrder: number;
  active: boolean;
  isFeatured: boolean;
  featuredOrder: number | null;
  images: Array<{ id: number; imageUrl: string; displayOrder: number }>;
  createdAt: string;
  updatedAt: string;
}

// Frontend product type (shape the UI components expect)
export interface FrontendProduct {
  id: number;
  name: string;
  image: string;
  quantity: number; // in grams
  price: number; // in rupees
  category?: string;
  categorySlug?: string;
  description?: string;
}

// Extract numeric value from packet_size (e.g., "100g" -> 100, "1kg" -> 1000)
function parsePacketSize(packetSize: string | null): number {
  if (!packetSize) return 0;
  const match = packetSize.match(/(\d+\.?\d*)\s*(g|kg|ml|l)/i);
  if (!match) return 0;

  const value = parseFloat(match[1]);
  const unit = match[2].toLowerCase();

  if (unit === 'kg' || unit === 'l') {
    return value * 1000;
  }
  return value;
}

// Product/category images come back as relative paths (e.g. /uploads/...) —
// only the catalog feed DTO prepends a base URL server-side. Resolving them
// against API_BASE_URL here only matters when storefront and API are on
// different origins (local dev); in prod Caddy proxies both under one
// domain so relative paths already work, but this keeps both cases correct.
function resolveUploadUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

function getImageUrl(images?: GoProduct['images']): string {
  if (images && images.length > 0) {
    return resolveUploadUrl(images[0].imageUrl);
  }
  return '/product-placeholder.webp';
}

export function mapProduct(p: GoProduct): FrontendProduct {
  return {
    id: p.id,
    name: p.title,
    image: getImageUrl(p.images),
    quantity: parsePacketSize(p.packetSize),
    price: p.price / 100,
    category: p.categoryName ?? undefined,
    categorySlug: p.categorySlug ?? undefined,
    description: p.description ?? undefined,
  };
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface HeroSlide {
  title: string;
  subtitle?: string | null;
  background_video_desktop_url?: string | null;
  background_video_mobile_url?: string | null;
  cta_text?: string | null;
  cta_link?: string | null;
}

export interface Testimonial {
  name: string;
  content: string | null;
  rating: number;
  avatarUrl: string | null;
}

export interface FAQ {
  question: string;
  answer: string;
}

interface HomeResponse {
  heroSlides: Array<{
    title: string | null;
    subtitle: string | null;
    imageUrl: string | null;
    videoUrl: string | null;
    mobileVideoUrl: string | null;
    linkUrl: string | null;
    linkText: string | null;
  }>;
  categories: Category[];
  featured: GoProduct[];
  testimonials: Array<{
    name: string;
    content: string | null;
    rating: number;
    avatarUrl: string | null;
  }>;
  faqs: Array<{ question: string; answer: string }>;
}

/**
 * Single per-request (SSR) call for the homepage — our API bundles hero
 * slides, categories, featured products, testimonials and FAQs into one
 * response. Called fresh on every request (output: 'server'), so admin
 * changes are live immediately with no rebuild.
 */
export async function fetchHome(): Promise<{
  heroSlides: HeroSlide[];
  categories: Category[];
  featured: FrontendProduct[];
  testimonials: Testimonial[];
  faqs: FAQ[];
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/home`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to fetch home data');
    const json: HomeResponse = await res.json();

    return {
      heroSlides: (json.heroSlides || []).map((s) => ({
        title: s.title ?? '',
        subtitle: s.subtitle,
        background_video_desktop_url: s.videoUrl,
        background_video_mobile_url: s.mobileVideoUrl || s.videoUrl,
        cta_text: s.linkText,
        cta_link: s.linkUrl,
      })),
      categories: (json.categories || []).map(resolveCategoryImage),
      featured: (json.featured || []).map(mapProduct),
      testimonials: json.testimonials || [],
      faqs: json.faqs || [],
    };
  } catch (error) {
    console.error('Error fetching home data:', error);
    return { heroSlides: [], categories: [], featured: [], testimonials: [], faqs: [] };
  }
}

export interface ProductQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string; // slug
  sort?: 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';
}

/**
 * Search, category filtering, and sorting all happen server-side (the Go API
 * does the LIKE/WHERE/ORDER BY) — this just forwards whatever's active.
 * Called both from products.astro (SSR, page 1) and directly from the
 * browser by AllProductsSection for filter changes and infinite scroll.
 */
export async function fetchProducts(query: ProductQuery = {}) {
  const { page = 1, limit = 20, search, category, sort } = query;
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search) params.set('search', search);
  if (category) params.set('category', category);
  if (sort) params.set('sort', sort);

  try {
    const res = await fetch(`${API_BASE_URL}/api/products?${params.toString()}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to fetch products');
    const json = await res.json();
    const items: GoProduct[] = json.items || [];
    return {
      products: items.map(mapProduct),
      pagination: {
        page: json.page ?? page,
        limit: json.limit ?? limit,
        total: json.total ?? 0,
        totalPages: json.totalPages ?? 0,
      },
    };
  } catch (error) {
    console.error('Error fetching products:', error);
    return { products: [], pagination: { page, limit, total: 0, totalPages: 0 } };
  }
}

function resolveCategoryImage(c: Category): Category {
  return c.imageUrl ? { ...c, imageUrl: resolveUploadUrl(c.imageUrl) } : c;
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/categories`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to fetch categories');
    const json: Category[] = (await res.json()) || [];
    return json.map(resolveCategoryImage);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
}

export async function createOrder(orderData: {
  orderType: 'pickup' | 'delivery';
  shopperName: string;
  phoneNumber: string;
  email: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  items: Array<{ productId: number; quantity: number }>;
  notes?: string;
}) {
  const res = await fetch(`${API_BASE_URL}/api/checkout`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to place order');
  }

  return res.json() as Promise<{ orderNumber: string }>;
}

// --- Customer accounts ---
//
// All customer-auth/account calls need credentials:'include' (cookie
// session) and, for mutating calls inside the authenticated group,
// X-CSRF-Token echoing the csrf_token cookie (double-submit CSRF, see
// internal/middleware/csrf.go). The cookie is minted by any earlier GET
// through that route group — customerStore's initial getMe() call covers
// this before any mutating call happens.

function getCSRFToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

async function customerFetch(path: string, options: RequestInit = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (method !== 'GET' && method !== 'HEAD') {
    headers['X-CSRF-Token'] = getCSRFToken();
  }

  const res = await fetch(`${API_BASE_URL}/api/customer${path}`, {
    ...options,
    method,
    credentials: 'include',
    headers,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || 'Request failed');
  }
  return json;
}

export interface Customer {
  id: number;
  name: string | null;
  email: string;
  phone: string | null;
  memberSince: string;
}

export interface Address {
  id: number;
  label: string | null;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export const signupRequestOtp = (email: string) =>
  customerFetch('/auth/signup/request-otp', { method: 'POST', body: JSON.stringify({ email }) });

export const signupVerify = (email: string, code: string, password: string) =>
  customerFetch('/auth/signup/verify', {
    method: 'POST',
    body: JSON.stringify({ email, code, password }),
  }) as Promise<{ customer: Customer }>;

export const customerLogin = (email: string, password: string) =>
  customerFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }) as Promise<{
    customer: Customer;
  }>;

export const customerLogout = () => customerFetch('/auth/logout', { method: 'POST' });

export const getMe = () => customerFetch('/auth/me') as Promise<{ customer: Customer }>;

export const requestPasswordReset = (email: string) =>
  customerFetch('/auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });

export const confirmPasswordReset = (email: string, code: string, newPassword: string) =>
  customerFetch('/auth/password-reset/confirm', {
    method: 'POST',
    body: JSON.stringify({ email, code, newPassword }),
  });

export const requestEmailChange = (newEmail: string) =>
  customerFetch('/email-change/request', { method: 'POST', body: JSON.stringify({ newEmail }) });

export const confirmEmailChange = (code: string) =>
  customerFetch('/email-change/confirm', { method: 'POST', body: JSON.stringify({ code }) }) as Promise<{
    customer: Customer;
  }>;

export const updatePhone = (phone: string) =>
  customerFetch('/phone', { method: 'PUT', body: JSON.stringify({ phone }) }) as Promise<{ customer: Customer }>;

export const updateName = (name: string) =>
  customerFetch('/name', { method: 'PUT', body: JSON.stringify({ name }) }) as Promise<{ customer: Customer }>;

export const listAddresses = () => customerFetch('/addresses') as Promise<Address[]>;

export interface AddressInput {
  label?: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export const createAddress = (input: AddressInput) =>
  customerFetch('/addresses', { method: 'POST', body: JSON.stringify(input) }) as Promise<Address>;

export const updateAddress = (id: number, input: AddressInput) =>
  customerFetch(`/addresses/${id}`, { method: 'PUT', body: JSON.stringify(input) }) as Promise<Address>;

export const deleteAddress = (id: number) => customerFetch(`/addresses/${id}`, { method: 'DELETE' });

export const setDefaultAddress = (id: number) => customerFetch(`/addresses/${id}/default`, { method: 'POST' });

export interface CustomerOrderSummary {
  id: number;
  orderNumber: string;
  orderType: string;
  orderStatus: string;
  total: number;
  orderDate: string;
  items: Array<{ productTitle: string; quantity: number }>;
}

export interface CustomerOrderLineItem {
  id: number;
  productId: number | null;
  productTitle: string;
  packetSize: string | null;
  quantity: number;
  price: number; // paise, per unit
}

export const listMyOrders = (page = 1, limit = 20) =>
  customerFetch(`/orders?page=${page}&limit=${limit}`) as Promise<{
    items: CustomerOrderSummary[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;

export const getMyOrder = (orderNumber: string) =>
  customerFetch(`/orders/${encodeURIComponent(orderNumber)}`) as Promise<{
    order: Omit<CustomerOrderSummary, 'items'> & {
      shopperName: string;
      phoneNumber: string;
      email: string | null;
      address: string | null;
      city: string | null;
      state: string | null;
      pincode: string | null;
      subtotal: number;
      deliveryFee: number;
      notes: string | null;
      items: CustomerOrderLineItem[];
    };
    history: Array<{ toStatus: string; notes: string | null; createdAt: string }>;
  }>;

// One-way, best-effort snapshot of the local cart pushed to the backend so
// admin can see what's currently in a logged-in customer's cart — never
// authoritative for checkout, and never called at all while logged out
// (see cartStore.ts, which gates this on customerStore's login state).
export const syncCart = (items: Array<{ productId: number; quantity: number }>) =>
  customerFetch('/cart', { method: 'PUT', body: JSON.stringify({ items }) });

export async function submitContact(data: {
  name: string;
  email: string;
  phone: string;
  message: string;
}) {
  const res = await fetch(`${API_BASE_URL}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json };
}
