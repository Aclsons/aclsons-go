import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, ArrowUpDown, ChevronDown, SlidersHorizontal, PackageSearch } from 'lucide-react';
import { fetchProducts, type FrontendProduct, type Category, type ProductQuery } from '@/lib/api';
import { colorForEmail } from '@/lib/avatarColor';
import ProductCardClient from '@/components/ui/ProductCardClient';

interface Pagination {
  page: number;
  total: number;
  totalPages: number;
}

interface AllProductsSectionProps {
  initialProducts: FrontendProduct[];
  initialCategories: Category[];
  initialPagination: Pagination;
}

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

type SortValue = NonNullable<ProductQuery['sort']>;

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: 'name-asc', label: 'Name (A–Z)' },
  { value: 'name-desc', label: 'Name (Z–A)' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

// A compact button + floating menu standing in for a native <select> — gives
// full control over styling that a native dropdown can't offer, and reads
// as a single deliberate control rather than a stock form element.
const SortMenu: React.FC<{ value: SortValue; onChange: (v: SortValue) => void }> = ({ value, onChange }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const current = SORT_OPTIONS.find((o) => o.value === value) ?? SORT_OPTIONS[0];

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:border-green-300"
      >
        <ArrowUpDown className="h-3.5 w-3.5 text-green-600" />
        {current.label}
        <ChevronDown className={`h-3.5 w-3.5 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-lg">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`block w-full px-4 py-2 text-left text-sm transition-colors ${
                opt.value === value ? 'bg-green-50 font-medium text-green-700' : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Search, category filtering, and sorting all happen server-side (see
// fetchProducts) — this component's job is tracking which query is active,
// showing its results, and loading further pages as the user scrolls.
const AllProductsSection: React.FC<AllProductsSectionProps> = ({
  initialProducts,
  initialCategories,
  initialPagination,
}) => {
  const [categories] = useState<Category[]>(initialCategories);
  const [products, setProducts] = useState<FrontendProduct[]>(initialProducts);
  const [pagination, setPagination] = useState<Pagination>(initialPagination);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortValue>('name-asc');

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const didMountRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Read URL params on mount (deep link from a category page)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const categoryParam = params.get('category');
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    }
  }, []);

  const loadPage = useCallback(
    async (page: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const { products: fetched, pagination: newPagination } = await fetchProducts({
        page,
        limit: PAGE_SIZE,
        search: searchQuery.trim() || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        sort: sortBy,
      });

      setProducts((prev) => (append ? [...prev, ...fetched] : fetched));
      setPagination({ page: newPagination.page, total: newPagination.total, totalPages: newPagination.totalPages });

      if (append) setLoadingMore(false);
      else setLoading(false);
    },
    [searchQuery, selectedCategory, sortBy],
  );

  // Search/category/sort changes go to the backend — debounced so typing
  // doesn't fire a request per keystroke. Skips the very first run since
  // that's exactly what SSR already fetched.
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const handle = setTimeout(() => {
      void loadPage(1, false);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, selectedCategory, sortBy]);

  // Infinite scroll: load the next page once the sentinel below the grid
  // comes into view, as long as there's more to load.
  useEffect(() => {
    const node = sentinelRef.current;
    const hasMore = pagination.page < pagination.totalPages;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore) {
          void loadPage(pagination.page + 1, true);
        }
      },
      { rootMargin: '600px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [pagination.page, pagination.totalPages, loading, loadingMore, loadPage]);

  const clearFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSortBy('name-asc');
    window.history.pushState({}, '', '/products');
  };

  const filtersActive = selectedCategory !== 'all' || searchQuery.trim() !== '' || sortBy !== 'name-asc';
  const hasMore = pagination.page < pagination.totalPages;

  return (
    <section className="bg-gradient-to-b from-green-50/50 to-white px-[13px] py-[30px] mob:py-[50px] md:py-[70px] lg:py-[50px]">
      <div className="mx-auto max-w-screen-2xl">
        <div className="pb-6 text-center mob:pb-8 lg:pb-10">
          <h2
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            className="text-2xl font-bold text-gray-900 mob:text-3xl lg:text-4xl"
          >
            All Products
          </h2>
          <p className="mt-1.5 text-sm text-gray-500">
            Everything on our shelves — {pagination.total} items and counting
          </p>
        </div>

        {/* Search */}
        <div className="mx-auto mb-5 max-w-2xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search for turmeric, rice, cardamom…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-200 bg-white py-3 pl-11 pr-11 text-sm shadow-sm outline-none transition-shadow focus:border-green-400 focus:ring-2 focus:ring-green-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category pills — each keeps a consistent color identity (same
            hashing approach used for avatars elsewhere in the app) so a
            long category list reads more like a spice rack than a form. */}
        <div className="mb-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-all ${
              selectedCategory === 'all'
                ? 'border-transparent bg-gray-900 text-white shadow-sm'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all ${
                selectedCategory === cat.slug
                  ? 'border-transparent bg-green-600 text-white shadow-sm'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-green-300 hover:text-green-700'
              }`}
            >
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorForEmail(cat.slug) }} />
              {cat.name}
            </button>
          ))}
        </div>

        {/* Result count + sort */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-500">
            Showing <span className="font-medium text-gray-700">{products.length}</span> of {pagination.total}
            {filtersActive && (
              <button type="button" onClick={clearFilters} className="ml-3 font-medium text-green-700 hover:underline">
                Clear filters
              </button>
            )}
          </p>
          <SortMenu value={sortBy} onChange={setSortBy} />
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-green-500 border-t-transparent" />
          </div>
        ) : products.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-4 mob:grid-cols-3 md:grid-cols-4 lg:gap-8 xl:grid-cols-5">
              {products.map((product) => (
                <ProductCardClient key={product.id} product={product} />
              ))}
            </div>

            {hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-10">
                {loadingMore && (
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-green-500 border-t-transparent" />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
              <PackageSearch className="h-8 w-8 text-green-600" />
            </div>
            <p className="mb-1 text-lg font-medium text-gray-700">Nothing matches that search</p>
            <p className="mb-5 text-sm text-gray-500">Try a different word, or browse by category instead.</p>
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 rounded-full bg-green-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Clear filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default AllProductsSection;
