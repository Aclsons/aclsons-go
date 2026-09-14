import React from 'react';
import type { Category } from '@/lib/api';

interface CategoryGridProps {
  categories: Category[];
}

// Real product photography that was already sitting unused in public/ —
// used as a sensible default when a category has no imageUrl set in the
// CMS yet, matched by keyword against the slug/name. Falls through to a
// styled initial-letter tile (see CategoryTile) for anything that doesn't
// match, rather than leaving a broken image.
const FALLBACK_IMAGE_RULES: { match: RegExp; src: string }[] = [
  { match: /rice/, src: '/rice-related-products.webp' },
  { match: /pulse|lentil|gram|dal|legume/, src: '/lagumes-pulses.webp' },
  { match: /spice/, src: '/spices.webp' },
  { match: /powder|flour|masala/, src: '/flours-powders.webp' },
  { match: /sweet|sugar|jaggery/, src: '/snacks-sweets.webp' },
  { match: /nut|dry.?fruit|cashew|almond|pista/, src: '/dry-fruits-nuts.webp' },
  { match: /snack/, src: '/snacks-sweets.webp' },
  { match: /salt|staple|kitchen/, src: '/kitchen-staples.webp' },
];

function resolveImage(category: Category): string | null {
  if (category.imageUrl) return category.imageUrl;
  const haystack = `${category.slug} ${category.name}`.toLowerCase();
  const rule = FALLBACK_IMAGE_RULES.find((r) => r.match.test(haystack));
  return rule?.src ?? null;
}

// A repeating 6-tile rhythm (large feature + wide + two squares + two
// wide) that tiles cleanly for any category count instead of a hand-
// curated layout that only works for one exact number of categories.
function tileSpanClasses(index: number): string {
  switch (index % 6) {
    case 0:
      return 'col-span-2 row-span-2 sm:col-span-2 sm:row-span-2';
    case 1:
      return 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1';
    case 2:
      return 'col-span-1 row-span-1 sm:col-span-1 sm:row-span-1';
    case 3:
      return 'col-span-1 row-span-1 sm:col-span-1 sm:row-span-1';
    case 4:
      return 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1';
    default:
      return 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1';
  }
}

const CategoryGrid: React.FC<CategoryGridProps> = ({ categories }) => {
  if (categories.length === 0) return null;

  return (
    <section className="px-[13px] py-[50px] lg:py-[100px]">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-8 lg:mb-10 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl mob:text-3xl lg:text-4xl font-semibold tracking-tight text-foreground">
            Shop by Category
          </h2>
          <a
            href="/products"
            className="hidden sm:inline-block shrink-0 border-b border-transparent pb-0.5 text-sm font-medium text-primary transition-colors hover:border-primary"
          >
            View all products
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 auto-rows-[150px] sm:auto-rows-[140px] lg:auto-rows-[160px] gap-3 sm:gap-4">
          {categories.map((category, i) => (
            <CategoryTile key={category.id} category={category} className={tileSpanClasses(i)} large={i % 6 === 0} />
          ))}
        </div>
      </div>
    </section>
  );
};

const CategoryTile: React.FC<{ category: Category; className: string; large: boolean }> = ({
  category,
  className,
  large,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const src = imgFailed ? null : resolveImage(category);

  return (
    <a
      href={`/products?category=${category.slug}`}
      className={`group relative overflow-hidden border border-border bg-ivory ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={category.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-forest-deep/[0.06]">
          <span className="font-display text-4xl font-semibold text-forest-deep/25">{category.name.charAt(0)}</span>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/10 to-transparent" />

      <div className={`absolute inset-x-0 bottom-0 p-3 sm:p-4 ${large ? 'lg:p-6' : ''}`}>
        <h3
          className={`font-display font-semibold leading-tight text-ivory ${
            large ? 'text-lg sm:text-xl lg:text-2xl' : 'text-sm sm:text-base'
          }`}
        >
          {category.name}
        </h3>
        {large && category.description && (
          <p className="mt-1 hidden max-w-xs text-sm text-ivory/80 sm:block">{category.description}</p>
        )}
      </div>

      <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full bg-gold opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
    </a>
  );
};

export default CategoryGrid;
