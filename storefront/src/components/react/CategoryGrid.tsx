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

const SHAPE_SPAN: Record<Shape, { col: number; row: number }> = {
  big: { col: 2, row: 2 },
  tall: { col: 1, row: 2 },
  wide: { col: 2, row: 1 },
  small: { col: 1, row: 1 },
};

// Two independent rhythms (mobile is a 2-col grid, desktop is 4) rather
// than one pattern scaled down — a "tall" tile only reads as a genuine
// bento shape once there's a "small" next to it to pair with, and that
// pairing is different at 2 columns than at 4. Cycle lengths are
// deliberately not round numbers (5 and 7) so the rhythm drifts relative
// to row bands instead of repeating identically every N tiles, which
// reads as more hand-placed for a typical 12-20 item category list.
const MOBILE_CYCLE: Shape[] = ['wide', 'tall', 'small', 'small', 'wide'];
const DESKTOP_CYCLE: Shape[] = ['big', 'wide', 'small', 'tall', 'small', 'wide', 'tall'];

interface Placement {
  colStart: number;
  colSpan: number;
  rowStart: number;
  rowSpan: number;
}

// Places each shape into a `columns`-wide grid using the same first-fit,
// top-to-bottom/left-to-right rule CSS's own dense auto-placement uses —
// except we run it ourselves so we know the exact result, which lets us
// close the one gap dense auto-placement can never fill on its own: empty
// cells trailing the last row, since there's no later item left to drop
// into them. Instead we stretch whatever tile already sits directly above
// each leftover cell down into it, so the grid always ends flush no matter
// how many categories exist.
function packGrid(shapes: Shape[], columns: number): Placement[] {
  const occupied: boolean[][] = [];
  const ensureRow = (r: number) => {
    while (occupied.length <= r) occupied.push(new Array(columns).fill(false));
  };
  const fits = (r: number, c: number, rowSpan: number, colSpan: number) => {
    if (c + colSpan > columns) return false;
    ensureRow(r + rowSpan - 1);
    for (let rr = r; rr < r + rowSpan; rr++) {
      for (let cc = c; cc < c + colSpan; cc++) {
        if (occupied[rr][cc]) return false;
      }
    }
    return true;
  };
  const occupy = (r: number, c: number, rowSpan: number, colSpan: number) => {
    for (let rr = r; rr < r + rowSpan; rr++) {
      for (let cc = c; cc < c + colSpan; cc++) occupied[rr][cc] = true;
    }
  };

  const placements: Placement[] = shapes.map((shape) => {
    const { col: colSpan, row: rowSpan } = SHAPE_SPAN[shape];
    for (let r = 0; ; r++) {
      for (let c = 0; c <= columns - colSpan; c++) {
        if (fits(r, c, rowSpan, colSpan)) {
          occupy(r, c, rowSpan, colSpan);
          return { rowStart: r + 1, rowSpan, colStart: c + 1, colSpan };
        }
      }
    }
  });

  const lastRow = occupied.length - 1;
  for (let c = 0; lastRow >= 0 && c < columns; c++) {
    if (occupied[lastRow][c]) continue;
    let r = lastRow - 1;
    while (r >= 0 && !occupied[r][c]) r--;
    if (r < 0) continue;
    const owner = placements.find(
      (p) =>
        p.rowStart - 1 <= r &&
        r < p.rowStart - 1 + p.rowSpan &&
        p.colStart - 1 <= c &&
        c < p.colStart - 1 + p.colSpan
    );
    if (owner) owner.rowSpan = lastRow - (owner.rowStart - 1) + 1;
  }

  return placements;
}

// Placement is expressed as CSS custom properties rather than Tailwind
// utility classes because the spans are computed at render time (not static
// strings Tailwind's build-time scanner can see) — a plain <style> block
// with a min-width media query switches between the mobile and desktop
// custom properties, so this works with zero JS and no hydration flash.
function placementStyle(mobile: Placement, desktop: Placement): React.CSSProperties {
  return {
    '--col-start': mobile.colStart,
    '--col-span': mobile.colSpan,
    '--row-start': mobile.rowStart,
    '--row-span': mobile.rowSpan,
    '--col-start-d': desktop.colStart,
    '--col-span-d': desktop.colSpan,
    '--row-start-d': desktop.rowStart,
    '--row-span-d': desktop.rowSpan,
  } as React.CSSProperties;
}

const CategoryGrid: React.FC<CategoryGridProps> = ({ categories }) => {
  if (categories.length === 0) return null;

  const mobilePlacements = packGrid(
    categories.map((_, i) => MOBILE_CYCLE[i % MOBILE_CYCLE.length]),
    2
  );
  const desktopPlacements = packGrid(
    categories.map((_, i) => DESKTOP_CYCLE[i % DESKTOP_CYCLE.length]),
    4
  );

  return (
    <section className="px-[13px] py-[50px] lg:py-[100px]">
      <style>{`
        .cat-tile {
          grid-column: var(--col-start) / span var(--col-span);
          grid-row: var(--row-start) / span var(--row-span);
        }
        @media (min-width: 640px) {
          .cat-tile {
            grid-column: var(--col-start-d) / span var(--col-span-d);
            grid-row: var(--row-start-d) / span var(--row-span-d);
          }
        }
      `}</style>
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

        <div className="grid grid-cols-2 sm:grid-cols-4 auto-rows-[180px] sm:auto-rows-[170px] lg:auto-rows-[200px] gap-3 sm:gap-4">
          {categories.map((category, i) => {
            const style = placementStyle(mobilePlacements[i], desktopPlacements[i]);
            const big = desktopPlacements[i].colSpan * desktopPlacements[i].rowSpan >= 4;
            return <CategoryTile key={category.id} category={category} style={style} big={big} />;
          })}
        </div>
      </div>
    </section>
  );
};

const CategoryTile: React.FC<{ category: Category; style: React.CSSProperties; big: boolean }> = ({
  category,
  style,
  big,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const src = imgFailed ? null : resolveImage(category);

  return (
    <a
      href={`/products?category=${category.slug}`}
      style={style}
      className="cat-tile group relative overflow-hidden border border-border bg-ivory"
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
