import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';

import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import 'swiper/css/effect-fade';

import { Autoplay, Pagination, Navigation, EffectFade } from 'swiper/modules';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { HeroSlide } from '@/lib/api';

// Fallback slides data (used if no slides provided)
const defaultSlides: HeroSlide[] = [
  {
    title: "86 Years of Trust, Quality, and Tradition in Every Pack.",
    subtitle: "",
    background_video_desktop_url: "/vid/hero-1.mp4",
    background_video_mobile_url: "/vid/hero-1-mob.mp4",
  },
  {
    title: "From Farm to Your Table: Premium Grains, Pulses, and Spices.",
    subtitle: "",
    background_video_desktop_url: "/vid/hero-2.mp4",
    background_video_mobile_url: "/vid/hero-2-mob.mp4",
  },
  {
    title: "Nourishing Homes with Purity and Freshness Since 1935.",
    subtitle: "",
    background_video_desktop_url: "/vid/hero-3.mp4",
    background_video_mobile_url: "/vid/hero-3-mob.mp4",
  }
];

interface HeroCarouselProps {
  slides?: HeroSlide[];
}

const HeroCarousel = ({ slides: providedSlides }: HeroCarouselProps) => {
  const slides = providedSlides && providedSlides.length > 0 ? providedSlides : defaultSlides;

  return (
    <section className="w-full aspect-[100/130] mob:aspect-[100/50] lg:aspect-[100/30]">
      <style>{`
        .hero-swiper .swiper-slide {
          position: absolute !important;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          opacity: 0 !important;
          transition: opacity 0.3s ease;
        }
        .hero-swiper .swiper-slide-active {
          opacity: 1 !important;
          position: relative !important;
        }
      `}</style>
      <Swiper
        modules={[Autoplay, Pagination, Navigation, EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        spaceBetween={0}
        centeredSlides={true}
        loop={true}
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
        }}
        navigation={{
          nextEl: ".hero-slider-next",
          prevEl: ".hero-slider-prev",
        }}
        className="w-full h-full hero-swiper"
      >
        {slides.map((slide, i) => (
          <SwiperSlide key={i}>
            <Slide slide={slide} index={i} />
          </SwiperSlide>
        ))}

        <div className="absolute top-0 left-0 h-full flex items-center z-50">
          <div className="rounded-full aspect-square flex items-center justify-center hero-slider-prev cursor-pointer">
            <ChevronLeft className="drop-shadow-base text-primary size-10 base:size-12 xl:size-14 2xl:size-16" />
          </div>
        </div>

        <div className="absolute top-0 right-0 h-full flex items-center z-50">
          <div className="rounded-full aspect-square flex items-center justify-center hero-slider-next cursor-pointer">
            <ChevronRight className="drop-shadow-base text-primary size-10 base:size-12 xl:size-14 2xl:size-16" />
          </div>
        </div>
      </Swiper>
    </section>
  );
};

const Slide: React.FC<{ slide: HeroSlide; index: number }> = ({ slide, index }) => {
  const desktopVideo = slide.background_video_desktop_url || `/vid/hero-${index + 1}.mp4`;
  const mobileVideo = slide.background_video_mobile_url || `/vid/hero-${index + 1}-mob.mp4`;

  return (
    <div className="text-lg bg-red-300 h-full flex items-center justify-center">
      <div className="relative w-full h-full">
        <div className="absolute top-0 left-0 h-full w-full bg-gradient-to-t from-white px-[13px] mob:px-[50px]">
          <div className="max-w-screen-2xl mx-auto h-full w-full flex items-end justify-start font-bold text-primary pb-[25px] xl:pb-[50px]">
            <div>
              <h1 className="text-center mob:text-left text-2xl mob:text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl">
                {slide.title}
                {slide.subtitle && (
                  <>
                    <br className="hidden mob:block" />
                    {slide.subtitle}
                  </>
                )}
              </h1>
              {slide.cta_text && slide.cta_link && (
                <div className="mt-4 mob:mt-6 text-center mob:text-left">
                  <a
                    href={slide.cta_link}
                    className="inline-block bg-primary text-white px-6 py-2.5 mob:px-8 mob:py-3 text-sm mob:text-base font-semibold hover:bg-primary/90 transition-colors"
                  >
                    {slide.cta_text}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        <video className="h-full object-cover hidden mob:block" autoPlay loop muted preload="auto">
          <source src={desktopVideo} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        <video className="w-full h-full object-cover mob:hidden" autoPlay loop muted preload="auto">
          <source src={mobileVideo} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      </div>
    </div>
  );
};

export default HeroCarousel;
