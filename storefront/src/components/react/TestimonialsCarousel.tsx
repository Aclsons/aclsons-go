import React, { useRef } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { Star } from 'lucide-react';
import type { Testimonial } from '@/lib/api';

interface TestimonialsCarouselProps {
  testimonials?: Testimonial[];
}

const SLIDE_CLASS = 'flex-[0_0_100%] mob:flex-[0_0_50%] md:flex-[0_0_33.333%] px-2';

const TestimonialsCarousel = ({ testimonials = [] }: TestimonialsCarouselProps) => {
  const autoplayForward = useRef(Autoplay({ delay: 3000, stopOnInteraction: false, stopOnMouseEnter: true }));
  const autoplayReverse = useRef(Autoplay({ delay: 3000, stopOnInteraction: false, stopOnMouseEnter: true }));

  const [rowARef] = useEmblaCarousel({ loop: true, align: 'start' }, [autoplayForward.current]);
  const [rowBRef] = useEmblaCarousel({ loop: true, align: 'start', direction: 'rtl' }, [autoplayReverse.current]);

  if (testimonials.length === 0) return null;

  return (
    <div className="min-w-screen flex items-center justify-center py-[50px] lg:py-[100px]">
      <div className="w-full px-5 text-gray-800">
        <div className="w-full max-w-6xl mx-auto">
          <h2 className="pb-3 mob:pb-6 md:pb-8 lg:pb-10 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
            What people are saying.
          </h2>

          <div className="overflow-hidden mb-5" ref={rowARef}>
            <div className="flex">
              {testimonials.map((testimonial, i) => (
                <div className={SLIDE_CLASS} key={i}>
                  <Card testimonial={testimonial} />
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden" ref={rowBRef} dir="rtl">
            <div className="flex">
              {testimonials.map((testimonial, i) => (
                <div className={SLIDE_CLASS} key={i} dir="ltr">
                  <Card testimonial={testimonial} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Card: React.FC<{ testimonial: Testimonial }> = ({ testimonial }) => {
  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-0.5 mb-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
      </div>
    );
  };

  const initials = testimonial.customer_name.charAt(0).toUpperCase();

  return (
    <div className="p-2">
      <div className="w-full mx-auto rounded-lg bg-gradient-to-tr from-neutral-50 to-gray-50 border border-gray-200 p-5 text-gray-800 font-light hover:shadow-md transition-all duration-300">
        <div className="w-full flex mb-4 items-center">
          <div className="overflow-hidden rounded-full aspect-square h-10 mob:h-14 bg-gray-50 border border-gray-200">
            {testimonial.avatar_url ? (
              <img
                height="100"
                width="100"
                className="aspect-square object-cover"
                src={testimonial.avatar_url}
                alt={testimonial.customer_name}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 font-semibold text-lg">
                {initials}
              </div>
            )}
          </div>
          <div className="flex-grow pl-3">
            <h6 className="font-bold text-base uppercase text-gray-600">
              {testimonial.customer_name}
            </h6>
            {testimonial.designation && (
              <p className="text-xs text-gray-500">{testimonial.designation}</p>
            )}
          </div>
        </div>
        {renderStars(testimonial.rating)}
        {testimonial.review_text && (
          <div className="w-full">
            <p className="text-sm mob:text-base leading-tight">
              <span className="text-lg leading-none italic font-bold text-gray-400 mr-1">&quot;</span>
              {testimonial.review_text}
              <span className="text-lg leading-none italic font-bold text-gray-400 ml-1">&quot;</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestimonialsCarousel;
