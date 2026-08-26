import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade, Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { imageUrl } from "../lib/api";
import type { HeroSlide } from "../lib/types";

export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  if (slides.length === 0) {
    return (
      <section className="relative w-full aspect-[100/60] sm:aspect-[100/38] bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
        <div className="text-center px-4">
          <h1 className="text-3xl lg:text-5xl font-bold text-gray-800 animate-fade-up">Premium spices &amp; groceries since 1935</h1>
          <p className="text-gray-600 mt-3 text-lg animate-fade-up" style={{ animationDelay: "100ms" }}>
            Browse Products
          </p>
          <a href="/products" className="btn-primary mt-6 inline-flex">
            Browse Products
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full">
      <Swiper
        modules={[Autoplay, EffectFade, Navigation, Pagination]}
        effect="fade"
        loop={slides.length > 1}
        autoplay={{ delay: 5000, disableOnInteraction: false }}
        navigation={{ prevEl: ".hero-prev", nextEl: ".hero-next" }}
        pagination={{ el: ".hero-pagination", clickable: true }}
        className="aspect-[100/60] sm:aspect-[100/38]"
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.id}>
            <div className="relative w-full h-full">
              {slide.videoUrl ? (
                <video src={imageUrl(slide.videoUrl)} autoPlay loop muted playsInline className="w-full h-full object-cover" />
              ) : (
                <img src={imageUrl(slide.imageUrl)} alt={slide.title ?? ""} className="w-full h-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-12 text-white">
                {slide.title && <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold animate-fade-up">{slide.title}</h1>}
                {slide.subtitle && (
                  <p className="mt-2 text-sm sm:text-lg max-w-xl animate-fade-up" style={{ animationDelay: "100ms" }}>
                    {slide.subtitle}
                  </p>
                )}
                {slide.linkUrl && slide.linkText && (
                  <a href={slide.linkUrl} className="btn-primary mt-4 inline-flex animate-fade-up" style={{ animationDelay: "200ms" }}>
                    {slide.linkText}
                  </a>
                )}
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
      <button className="hero-prev absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow" aria-label="Previous slide">
        ‹
      </button>
      <button className="hero-next absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-white flex items-center justify-center shadow" aria-label="Next slide">
        ›
      </button>
      <div className="hero-pagination absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5" />
    </section>
  );
}
