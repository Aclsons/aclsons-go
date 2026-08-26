import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
import { imageUrl } from "../lib/api";
import type { Testimonial } from "../lib/types";

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          xmlns="http://www.w3.org/2000/svg"
          className={`w-4 h-4 ${i < rating ? "text-yellow-400" : "text-gray-200"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.958a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.446a1 1 0 0 0-.363 1.118l1.287 3.957c.3.922-.755 1.688-1.538 1.118l-3.367-2.445a1 1 0 0 0-1.176 0l-3.367 2.445c-.783.57-1.838-.196-1.538-1.118l1.287-3.957a1 1 0 0 0-.363-1.118L2.063 9.385c-.783-.57-.38-1.81.588-1.81h4.163a1 1 0 0 0 .95-.69l1.285-3.958z" />
        </svg>
      ))}
    </div>
  );
}

function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center overflow-hidden flex-shrink-0">
          {t.avatarUrl ? (
            <img src={imageUrl(t.avatarUrl)} alt={t.name} className="w-full h-full object-cover" />
          ) : (
            <span className="font-bold text-green-600">{t.name.charAt(0)}</span>
          )}
        </div>
        <div>
          <p className="font-semibold text-gray-800 text-sm">{t.name}</p>
          <Stars rating={t.rating} />
        </div>
      </div>
      <p className="text-sm text-gray-600 leading-relaxed flex-1">&ldquo;{t.content}&rdquo;</p>
    </div>
  );
}

export default function TestimonialCarousel({ testimonials }: { testimonials: Testimonial[] }) {
  if (testimonials.length === 0) return null;
  const showSecond = testimonials.length > 3;

  const row = (reverse: boolean, delay: number) => (
    <Swiper
      modules={[Autoplay]}
      loop
      autoplay={{ delay, disableOnInteraction: false, reverseDirection: reverse }}
      spaceBetween={16}
      breakpoints={{
        0: { slidesPerView: 1 },
        640: { slidesPerView: 2 },
        1024: { slidesPerView: 3 },
      }}
    >
      {testimonials.map((t) => (
        <SwiperSlide key={t.id} className="h-auto pb-2">
          <TestimonialCard t={t} />
        </SwiperSlide>
      ))}
    </Swiper>
  );

  return (
    <div className="space-y-4">
      {row(false, 3000)}
      {showSecond && row(true, 3000)}
    </div>
  );
}
