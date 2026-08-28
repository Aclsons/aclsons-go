import React, { useCallback, useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { HeroSlide } from '@/lib/api';

interface HeroCarouselProps {
  slides?: HeroSlide[];
}

const HeroCarousel = ({ slides = [] }: HeroCarouselProps) => {
  const autoplay = useRef(Autoplay({ delay: 5000, stopOnInteraction: false }));
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [autoplay.current]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  if (slides.length === 0) return null;

  return (
    <section className="relative w-full aspect-[100/130] mob:aspect-[100/50] lg:aspect-[100/30]">
      <div className="h-full overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {slides.map((slide, i) => (
            <div className="h-full flex-[0_0_100%]" key={i}>
              <Slide slide={slide} index={i} />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={scrollPrev}
        aria-label="Previous slide"
        className="absolute top-0 left-0 h-full flex items-center z-50"
      >
        <span className="rounded-full aspect-square flex items-center justify-center cursor-pointer">
          <ChevronLeft className="drop-shadow-base text-primary size-10 base:size-12 xl:size-14 2xl:size-16" />
        </span>
      </button>

      <button
        type="button"
        onClick={scrollNext}
        aria-label="Next slide"
        className="absolute top-0 right-0 h-full flex items-center z-50"
      >
        <span className="rounded-full aspect-square flex items-center justify-center cursor-pointer">
          <ChevronRight className="drop-shadow-base text-primary size-10 base:size-12 xl:size-14 2xl:size-16" />
        </span>
      </button>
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
