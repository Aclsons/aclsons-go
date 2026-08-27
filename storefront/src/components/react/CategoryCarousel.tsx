import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';

import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

import { Autoplay } from 'swiper/modules';
import type { Category } from '@/lib/api';

interface CategoryCarouselProps {
  categories: Category[];
}

// Categories are fetched server-side (SSR, per request) in index.astro and
// passed in as a prop — no client fetch needed, so there's no loading state.
const CategoryCarousel = ({ categories }: CategoryCarouselProps) => {
  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="py-[50px] lg:py-[100px]">
      <div className="max-w-[1600px] mx-auto">
        <h2 className="pb-10 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
          Browse by Categories
        </h2>
        <div className="justify-between relative flex items-center gap-[30px]">
          <div className="h-full w-[80px] hidden 2xl:block absolute top-0 left-0 bg-gradient-to-r from-white to-transparent z-50"></div>
          <div className="h-full w-[80px] hidden 2xl:block absolute top-0 right-0 bg-gradient-to-l from-white to-transparent z-50"></div>

          <Swiper
            modules={[Autoplay]}
            spaceBetween={20}
            slidesPerView={2.5}
            loop={true}
            speed={1000}
            autoplay={{
              delay: 2500,
              disableOnInteraction: false,
            }}
            breakpoints={{
              405: {
                slidesPerView: 3,
                spaceBetween: 15,
              },
              550: {
                slidesPerView: 4,
                spaceBetween: 15,
              },
              640: {
                slidesPerView: 4,
                spaceBetween: 20,
              },
              768: {
                slidesPerView: 4,
                spaceBetween: 20,
              },
              1024: {
                slidesPerView: 5,
                spaceBetween: 20,
              },
              1300: {
                slidesPerView: 6,
                spaceBetween: 20,
              },
            }}
            className="w-full h-full"
          >
            {categories.map((category) => (
              <SwiperSlide key={category.id}>
                <Slide
                  img={category.imageUrl || ''}
                  name={category.name}
                  slug={category.slug}
                />
              </SwiperSlide>
            ))}
          </Swiper>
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
