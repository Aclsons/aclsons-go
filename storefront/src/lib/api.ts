import type {
  HomeResponse,
  Paginated,
  Product,
  Category,
  CheckoutRequest,
  ContactRequest,
} from "./types";

const API_URL = import.meta.env.PUBLIC_API_URL || "http://localhost:8080";

export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore
    }
    throw new ApiError(message);
  }

  return res.json() as Promise<T>;
}

export function getHome(): Promise<HomeResponse> {
  return request<HomeResponse>("/api/home");
}

export interface ProductsQuery {
  search?: string;
  category?: string;
  sort?: string;
  page?: number;
}

export function getProducts(query: ProductsQuery = {}): Promise<Paginated<Product>> {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.category) params.set("category", query.category);
  if (query.sort) params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const qs = params.toString();
  return request<Paginated<Product>>(`/api/products${qs ? `?${qs}` : ""}`);
}

export function getProduct(id: number): Promise<Product> {
  return request<Product>(`/api/products/${id}`);
}

export function getCategories(): Promise<Category[]> {
  return request<Category[]>("/api/categories");
}

export function submitCheckout(body: CheckoutRequest): Promise<{ orderNumber: string }> {
  return request<{ orderNumber: string }>("/api/checkout", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function submitContact(body: ContactRequest): Promise<{ success: boolean }> {
  return request<{ success: boolean }>("/api/contact", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function imageUrl(path: string | null | undefined): string {
  if (!path) return "/placeholder.svg";
  if (path.startsWith("http")) return path;
  return `${API_URL}${path}`;
}

export function formatRupees(paise: number): string {
  return (paise / 100).toFixed(2);
}
