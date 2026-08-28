import React, { useState, useEffect, useRef, useCallback } from 'react';
import { fetchProducts, type FrontendProduct, type Category, type ProductQuery } from '@/lib/api';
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
  const [sortBy, setSortBy] = useState<NonNullable<ProductQuery['sort']>>('name-asc');
  const [showFilters, setShowFilters] = useState<boolean>(false);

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
      setShowFilters(true);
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
    <section className="px-[13px] py-[30px] mob:py-[50px] md:py-[70px] lg:py-[50px]">
      <div className="mx-auto max-w-screen-2xl">
        <h2 className="pb-6 mob:pb-6 md:pb-8 lg:pb-10 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
          All Products
        </h2>

        {/* Filter Toggle Button (Mobile) */}
        <div className="mb-4 flex justify-between items-center lg:hidden">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
          <p className="text-gray-600">{pagination.total} products</p>
        </div>

        {/* Filters Section */}
        <div className={`mb-6 lg:mb-8 ${showFilters ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-gray-50 p-4 lg:p-6 rounded-lg space-y-4">
            {/* Search Bar */}
            <div className="w-full">
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sort By
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as NonNullable<ProductQuery['sort']>)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="name-asc">Name (A-Z)</option>
                  <option value="name-desc">Name (Z-A)</option>
                  <option value="price-asc">Price (Low to High)</option>
                  <option value="price-desc">Price (High to Low)</option>
                </select>
              </div>
            </div>

            {/* Clear Filters Button */}
            {filtersActive && (
              <div className="flex justify-end">
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-red-500 border border-red-500 rounded-lg hover:bg-red-50 transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Product Count (Desktop) */}
        <div className="hidden lg:flex justify-between items-center mb-4">
          <p className="text-gray-600">
            Showing {products.length} of {pagination.total} products
          </p>
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
          </div>
        ) : products.length > 0 ? (
          <>
            <div className="grid grid-cols-2 mob:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-8">
              {products.map((product) => (
                <ProductCardClient key={product.id} product={product} />
              ))}
            </div>

            {hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-10">
                {loadingMore && (
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-xl text-gray-500 mb-4">No products found</p>
            <button
              onClick={clearFilters}
              className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default AllProductsSection;
