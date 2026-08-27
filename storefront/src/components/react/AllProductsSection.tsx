import React, { useState, useEffect, useMemo } from 'react';
import type { FrontendProduct, Category } from '@/lib/api';
import ProductCardClient from '@/components/ui/ProductCardClient';

interface AllProductsSectionProps {
  initialProducts: FrontendProduct[];
  initialCategories: Category[];
}

// Products/categories are fetched server-side (SSR, per request) in
// products.astro and passed in — no client fetch/loading/error state needed.
// Filtering/sorting below stays client-side since that's genuine interactivity.
const AllProductsSection: React.FC<AllProductsSectionProps> = ({ initialProducts, initialCategories }) => {
  const [products] = useState<FrontendProduct[]>(initialProducts);
  const [categories] = useState<Category[]>(initialCategories);

  // Filter and sort states
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('name-asc');
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Read URL params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const categoryParam = params.get('category');
    if (categoryParam) {
      setSelectedCategory(categoryParam);
      setShowFilters(true);
    }
  }, []);

  // Filter and sort products
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...products];

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => p.categorySlug === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.category?.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query)
      );
    }

    // Filter by price range
    if (minPrice) {
      const min = parseFloat(minPrice);
      filtered = filtered.filter(p => p.price >= min);
    }
    if (maxPrice) {
      const max = parseFloat(maxPrice);
      filtered = filtered.filter(p => p.price <= max);
    }

    // Sort products
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        default:
          return 0;
      }
    });

    return filtered;
  }, [products, selectedCategory, searchQuery, minPrice, maxPrice, sortBy]);

  const clearFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('name-asc');
    window.history.pushState({}, '', '/products');
  };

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
          <p className="text-gray-600">{filteredAndSortedProducts.length} products</p>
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

              {/* Price Range - Hidden but kept for future use */}
              <div className="hidden">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Min Price (₹)
                </label>
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="hidden">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Price (₹)
                </label>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sort By
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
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
            {(selectedCategory !== 'all' || searchQuery || minPrice || maxPrice || sortBy !== 'name-asc') && (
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
          <p className="text-gray-600">Showing {filteredAndSortedProducts.length} of {products.length} products</p>
        </div>

        {/* Products Grid */}
        {filteredAndSortedProducts.length > 0 ? (
          <div className="grid grid-cols-2 mob:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-8">
            {filteredAndSortedProducts.map((product) => (
              <ProductCardClient key={product.id} product={product} />
            ))}
          </div>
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
