import { useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard";
import { getProducts } from "../lib/api";
import type { Category, Paginated, Product } from "../lib/types";

const sortOptions = [
  { value: "name-asc", label: "Name A-Z" },
  { value: "name-desc", label: "Name Z-A" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

interface Props {
  categories: Category[];
  initial: Paginated<Product>;
  initialSearch: string;
  initialCategory: string;
  initialSort: string;
}

export default function ProductsBrowser({ categories, initial, initialSearch, initialCategory, initialSort }: Props) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort || "name-asc");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Paginated<Product>>(initial);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextFetch = useRef(true);

  function syncUrl(next: { search: string; category: string; sort: string; page: number }) {
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.category) params.set("category", next.category);
    if (next.sort && next.sort !== "name-asc") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    const url = qs ? `/products?${qs}` : "/products";
    window.history.pushState({}, "", url);
  }

  async function fetchProducts(next: { search: string; category: string; sort: string; page: number }) {
    setLoading(true);
    try {
      const data = await getProducts({
        search: next.search || undefined,
        category: next.category || undefined,
        sort: next.sort,
        page: next.page,
      });
      setResult(data);
      syncUrl(next);
    } finally {
      setLoading(false);
    }
  }

  // Astro strips search params from a prerendered page's URL at build time
  // (they don't exist yet), so `initial*` props are only ever the unfiltered
  // default. On mount, reconcile against the *real* browser URL — this is
  // what makes e.g. a "/products?category=spices" link from the home page
  // actually land pre-filtered instead of showing the unfiltered default.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlSearch = params.get("search") ?? "";
    const urlCategory = params.get("category") ?? "";
    const urlSort = params.get("sort") ?? "name-asc";
    const urlPage = Number(params.get("page") ?? "1") || 1;

    const changed =
      urlSearch !== initialSearch ||
      urlCategory !== initialCategory ||
      urlSort !== (initialSort || "name-asc") ||
      urlPage !== 1;

    if (changed) {
      skipNextFetch.current = true;
      setSearch(urlSearch);
      setCategory(urlCategory);
      setSort(urlSort);
      setPage(urlPage);
      fetchProducts({ search: urlSearch, category: urlCategory, sort: urlSort, page: urlPage });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      fetchProducts({ search, category, sort, page: 1 });
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, sort]);

  function goToPage(p: number) {
    setPage(p);
    fetchProducts({ search, category, sort, page: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="input-field sm:flex-1"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field sm:w-56">
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field sm:w-56">
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <p className="text-sm text-gray-500 mb-4">
        {loading ? "Loading…" : `Showing ${result.items.length} of ${result.total} products`}
      </p>

      {result.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
          <p className="text-base font-medium">No products found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 stagger-children">
          {result.items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {result.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-10">
          {Array.from({ length: result.totalPages }).map((_, i) => {
            const p = i + 1;
            return (
              <button
                key={p}
                onClick={() => goToPage(p)}
                className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                  p === page ? "bg-green-600 text-white" : "bg-white border border-gray-200 text-gray-700 hover:bg-green-50"
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
