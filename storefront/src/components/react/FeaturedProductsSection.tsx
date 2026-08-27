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
        <h2 className="pb-6 mob:pb-6 md:pb-8 lg:pb-10 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
          Featured Products
        </h2>
        <div className="grid grid-cols-2 mob:grid-cols-3 md:grid-cols-4 gap-4 lg:gap-8">
          {products.map((product) => (
            <ProductCardClient key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProductsSection;
