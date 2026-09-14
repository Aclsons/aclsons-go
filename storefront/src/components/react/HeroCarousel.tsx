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
    <section className="relative w-full aspect-[100/130] mob:aspect-[100/50] lg:aspect-[100/30] bg-forest-deep">
      <div className="h-full overflow-hidden" ref={emblaRef}>
        <div className="flex h-full">
          {slides.map((slide, i) => (
            <div className="h-full flex-[0_0_100%]" key={i}>
              <Slide slide={slide} index={i} />
            </div>
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={scrollPrev}
            aria-label="Previous slide"
            className="group absolute left-3 top-1/2 z-50 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-ivory/30 bg-forest-deep/40 text-ivory backdrop-blur-sm transition-colors duration-200 hover:border-gold hover:bg-forest-deep/70 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={scrollNext}
            aria-label="Next slide"
            className="group absolute right-3 top-1/2 z-50 hidden h-11 w-11 -translate-y-1/2 items-center justify-center border border-ivory/30 bg-forest-deep/40 text-ivory backdrop-blur-sm transition-colors duration-200 hover:border-gold hover:bg-forest-deep/70 sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </section>
  );
};

const Slide: React.FC<{ slide: HeroSlide; index: number }> = ({ slide, index }) => {
  const desktopVideo = slide.background_video_desktop_url || `/vid/hero-${index + 1}.mp4`;
  const mobileVideo = slide.background_video_mobile_url || `/vid/hero-${index + 1}-mob.mp4`;

  return (
    <div className="relative h-full w-full bg-forest-deep">
      {/* Dark scrim regardless of what plays behind it — keeps the headline
          legible against any video and reads intentional even if a slide
          has no video at all, rather than exposing a bare fallback color. */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-forest-deep via-forest-deep/50 to-forest-deep/20 px-[13px] mob:px-[50px]">
        <div className="mx-auto flex h-full w-full max-w-screen-2xl items-end justify-start pb-[35px] xl:pb-[60px]">
          <div>
            <h1 className="font-display text-center mob:text-left text-3xl mob:text-4xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-semibold leading-[1.05] tracking-tight text-ivory">
              {slide.title}
              {slide.subtitle && (
                <>
                  <br className="hidden mob:block" />
                  <span className="text-gold">{slide.subtitle}</span>
                </>
              )}
            </h1>
            {slide.cta_text && slide.cta_link && (
              <div className="mt-5 mob:mt-8 text-center mob:text-left">
                <a
                  href={slide.cta_link}
                  className="inline-block bg-gold px-7 py-3 mob:px-9 mob:py-3.5 text-sm mob:text-base font-semibold text-forest-deep transition-colors hover:bg-ivory"
                >
                  {slide.cta_text}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      <video className="h-full w-full object-cover hidden mob:block opacity-80" autoPlay loop muted preload="auto">
        <source src={desktopVideo} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <video className="w-full h-full object-cover mob:hidden opacity-80" autoPlay loop muted preload="auto">
        <source src={mobileVideo} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
};

export default HeroCarousel;
