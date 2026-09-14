import React from 'react';
import type { Category } from '@/lib/api';

interface CategoryGridProps {
  categories: Category[];
}

// Dedicated category photography, keyed by slug — used as the default when
// a category has no imageUrl set in the CMS yet. Falls through to a styled
// initial-letter tile (see CategoryTile) for anything that doesn't match
// (e.g. a newly added category with no photo yet), rather than a broken image.
const FALLBACK_IMAGE_BY_SLUG: Record<string, string> = {
  rice: '/rice-cat.webp',
  pulses: '/pulses-cat.webp',
  spices: '/spice-cat.webp',
  powders: '/powders-cat.webp',
  wheat: '/wheat-cat.webp',
  protein: '/protien-cat.webp',
  salt: '/salt-cat.webp',
  sweets: '/sweat-cat.webp',
  vegetables: '/vegitables-cat.webp',
  oil: '/oil-cat.webp',
  acid: '/acid-cat.webp',
  nuts: '/nuts-cat.webp',
  fruits: '/fruites-cat.webp',
  incense: '/incense-cat.webp',
};

function resolveImage(category: Category): string | null {
  if (category.imageUrl) return category.imageUrl;
  return FALLBACK_IMAGE_BY_SLUG[category.slug] ?? null;
}

type Shape = 'big' | 'tall' | 'wide' | 'small';

const SHAPE_CLASSES: Record<Shape, string> = {
  big: 'col-span-2 row-span-2',
  tall: 'col-span-1 row-span-2',
  wide: 'col-span-2 row-span-1',
  small: 'col-span-1 row-span-1',
};

// Two independent rhythms (mobile is a 2-col grid, desktop is 4) rather
// than one pattern scaled down — a "tall" tile only reads as a genuine
// bento shape once there's a "small" next to it to pair with, and that
// pairing is different at 2 columns than at 4. Cycle lengths are
// deliberately not round numbers (5 and 7) so the rhythm drifts relative
// to row bands instead of repeating identically every N tiles, which
// reads as more hand-placed for a typical 12-20 item category list.
// grid-flow-dense (set on the container) backfills any gaps these leave.
const MOBILE_CYCLE: Shape[] = ['wide', 'tall', 'small', 'small', 'wide'];
const DESKTOP_CYCLE: Shape[] = ['big', 'wide', 'small', 'tall', 'small', 'wide', 'tall'];

function tileSpan(index: number): { className: string; shape: Shape } {
  const mobileShape = MOBILE_CYCLE[index % MOBILE_CYCLE.length];
  const desktopShape = DESKTOP_CYCLE[index % DESKTOP_CYCLE.length];
  const desktopClasses = SHAPE_CLASSES[desktopShape]
    .split(' ')
    .map((c) => `sm:${c}`)
    .join(' ');
  return { className: `${SHAPE_CLASSES[mobileShape]} ${desktopClasses}`, shape: desktopShape };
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

        <div className="grid grid-cols-2 sm:grid-cols-4 grid-flow-dense auto-rows-[180px] sm:auto-rows-[170px] lg:auto-rows-[200px] gap-3 sm:gap-4">
          {categories.map((category, i) => {
            const { className, shape } = tileSpan(i);
            return <CategoryTile key={category.id} category={category} className={className} shape={shape} />;
          })}
        </div>
      </div>
    </section>
  );
};

const CategoryTile: React.FC<{ category: Category; className: string; shape: Shape }> = ({
  category,
  className,
  shape,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const src = imgFailed ? null : resolveImage(category);
  const big = shape === 'big';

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

      <div className={`absolute inset-x-0 bottom-0 p-3 sm:p-4 ${big ? 'lg:p-6' : ''}`}>
        <h3
          className={`font-display font-semibold leading-tight text-ivory ${
            big ? 'text-lg sm:text-xl lg:text-2xl' : 'text-sm sm:text-base lg:text-lg'
          }`}
        >
          {category.name}
        </h3>
        {big && category.description && (
          <p className="mt-1 hidden max-w-xs text-sm text-ivory/80 sm:block">{category.description}</p>
        )}
      </div>

      <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full bg-gold opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
    </a>
  );
};

export default CategoryGrid;
