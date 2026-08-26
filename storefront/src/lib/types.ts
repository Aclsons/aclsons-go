export interface ProductImage {
  id: number;
  imageUrl: string;
  displayOrder: number;
}

export interface Product {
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
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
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
  id: number;
  title: string | null;
  subtitle: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  linkUrl: string | null;
  linkText: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface FAQ {
  id: number;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
}

export interface Testimonial {
  id: number;
  name: string;
  content: string;
  rating: number;
  avatarUrl: string | null;
  isActive: boolean;
  displayOrder: number;
}

export interface HomeResponse {
  heroSlides: HeroSlide[];
  categories: Category[];
  featured: Product[];
  testimonials: Testimonial[];
  faqs: FAQ[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CheckoutItem {
  productId: number;
  quantity: number;
}

export interface CheckoutRequest {
  orderType: "pickup" | "delivery";
  shopperName: string;
  phoneNumber: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  notes?: string;
  items: CheckoutItem[];
}

export interface ContactRequest {
  name: string;
  email?: string;
  phone?: string;
  message: string;
}
