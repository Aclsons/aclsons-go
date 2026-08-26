import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
import { imageUrl } from "../lib/api";
import type { Category } from "../lib/types";

export default function CategoryCarousel({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <Swiper
      modules={[Autoplay]}
      loop={categories.length > 6}
      autoplay={{ delay: 2500, disableOnInteraction: false }}
      spaceBetween={16}
      breakpoints={{
        0: { slidesPerView: 2 },
        480: { slidesPerView: 3 },
        768: { slidesPerView: 4 },
        1024: { slidesPerView: 5 },
        1280: { slidesPerView: 6 },
      }}
    >
      {categories.map((category) => (
        <SwiperSlide key={category.id}>
          <a href={`/products?category=${category.slug}`} className="flex flex-col items-center gap-2 group">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-green-50 border border-green-100 overflow-hidden flex items-center justify-center group-hover:border-green-300 transition-colors">
              {category.imageUrl ? (
                <img src={imageUrl(category.imageUrl)} alt={category.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold text-green-600">{category.name.charAt(0)}</span>
              )}
            </div>
            <span className="text-sm font-medium text-gray-700 group-hover:text-green-600 transition-colors text-center">{category.name}</span>
          </a>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
