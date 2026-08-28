import React, { useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import type { Category } from '@/lib/api';

interface CategoryCarouselProps {
  categories: Category[];
}

// Embla lays out slides via inline transforms it applies itself, not an
// external stylesheet — unlike Swiper (previously used here), there's no
// bundled CSS that can get mangled by the build and silently fall back to
// a plain block layout (which is what "renders vertically" actually was).
const CategoryCarousel = ({ categories }: CategoryCarouselProps) => {
  const autoplay = useRef(Autoplay({ delay: 2500, stopOnInteraction: false, stopOnMouseEnter: true }));
  const [emblaRef] = useEmblaCarousel({ loop: true, align: 'start' }, [autoplay.current]);

  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="py-[50px] lg:py-[100px]">
      <div className="max-w-[1600px] mx-auto">
        <h2 className="pb-10 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
          Browse by Categories
        </h2>
        <div className="relative px-[13px]">
          <div className="h-full w-[80px] hidden 2xl:block absolute top-0 left-0 bg-gradient-to-r from-white to-transparent z-50 pointer-events-none"></div>
          <div className="h-full w-[80px] hidden 2xl:block absolute top-0 right-0 bg-gradient-to-l from-white to-transparent z-50 pointer-events-none"></div>

          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex-[0_0_40%] mob:flex-[0_0_33.333%] md:flex-[0_0_25%] lg:flex-[0_0_20%] xl:flex-[0_0_16.666%] px-2.5"
                >
                  <Slide img={category.imageUrl || ''} name={category.name} slug={category.slug} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Slide: React.FC<{ img: string; name: string; slug: string }> = ({ img, name, slug }) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  return (
  <a href={`/products?category=${slug}`} className="text-lg h-full flex flex-col items-center justify-center group cursor-pointer">
    <div className="rounded-full !aspect-square h-full bg-primary/30 group-hover:bg-primary transition-all duration-300 overflow-visible">
      {img && !imgFailed ? (
        <img
          src={img}
          height="80"
          width="200"
          alt={`Category ${name}`}
          onError={() => setImgFailed(true)}
          className="object-contain w-fit h-[100px] sm:h-[120px] md:h-[140px] lg:h-[160px] xl:h-[180px] group-hover:scale-105 transition-all duration-300"
        />
      ) : (
        <div className="flex items-center justify-center h-[100px] sm:h-[120px] md:h-[140px] lg:h-[160px] xl:h-[180px] text-4xl font-bold text-white">
          {name.charAt(0)}
        </div>
      )}
    </div>
    <p className="font-bld text-center mt-5 text-base md:text-lg lg:text-xl font-semibold text-gray-800">
      {name}
    </p>
  </a>
  );
};

export default CategoryCarousel;
