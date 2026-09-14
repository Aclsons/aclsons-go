import React from 'react';
import type { FrontendProduct } from '@/lib/api';
import ProductCardClient from '@/components/ui/ProductCardClient';

interface FeaturedProductsSectionProps {
  products: FrontendProduct[];
}

// Featured products are fetched server-side (SSR, per request) in index.astro
// and passed in as a prop — no client fetch, so no loading/error state needed.
const FeaturedProductsSection: React.FC<FeaturedProductsSectionProps> = ({ products }) => {
  if (products.length === 0) {
    return null;
  }

  return (
    <section className="px-[13px] py-[30px] mob:py-[50px] md:py-[70px]">
      <div className="max-w-screen-2xl mx-auto">
        <div className="mb-6 mob:mb-8 md:mb-10 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl mob:text-3xl lg:text-4xl font-semibold tracking-tight text-foreground">
            Featured Products
          </h2>
          <a
            href="/products"
            className="hidden sm:inline-block shrink-0 border-b border-transparent pb-0.5 text-sm font-medium text-primary transition-colors hover:border-primary"
          >
            View all products
          </a>
        </div>
        <div className="grid grid-cols-2 mob:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
          {products.map((product) => (
            <ProductCardClient key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProductsSection;
