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

function getImageUrl(images?: GoProduct['images']): string {
  if (images && images.length > 0) {
    return images[0].imageUrl;
  }
  return '/placeholder-product.svg';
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
  customer_name: string;
  review_text?: string | null;
  rating: number;
  designation?: string | null;
  avatar_url?: string | null;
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
    linkUrl: string | null;
    linkText: string | null;
  }>;
  categories: Category[];
  featured: GoProduct[];
  testimonials: Array<{
    name: string;
    content: string;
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
        background_video_mobile_url: s.videoUrl,
        cta_text: s.linkText,
        cta_link: s.linkUrl,
      })),
      categories: json.categories || [],
      featured: (json.featured || []).map(mapProduct),
      testimonials: (json.testimonials || []).map((t) => ({
        customer_name: t.name,
        review_text: t.content,
        rating: t.rating,
        designation: undefined,
        avatar_url: t.avatarUrl,
      })),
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

export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/categories`, {
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error('Failed to fetch categories');
    return (await res.json()) || [];
  } catch (error) {
    console.error('Error fetching categories:', error);
    return [];
  }
}

export async function createOrder(orderData: {
  orderType: 'pickup' | 'delivery';
  shopperName: string;
  phoneNumber: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  items: Array<{ productId: number; quantity: number }>;
  notes?: string;
}) {
  const res = await fetch(`${API_BASE_URL}/api/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to place order');
  }

  return res.json() as Promise<{ orderNumber: string }>;
}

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
