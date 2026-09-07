import React from 'react';
import { MapPin, Star } from 'lucide-react';
import type { Testimonial } from '@/lib/api';
import { colorForEmail, initialFor } from '@/lib/avatarColor';

interface TestimonialsWallProps {
  testimonials?: Testimonial[];
}

const STAR_GOLD = '#fbbc04';

const StarRow: React.FC<{ rating: number }> = ({ rating }) => (
  <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((star) =>
      star <= rating ? (
        <Star key={star} className="h-4 w-4" style={{ fill: STAR_GOLD, color: STAR_GOLD }} />
      ) : (
        <Star key={star} className="h-4 w-4 text-gray-300" />
      ),
    )}
  </div>
);

const Card: React.FC<{ testimonial: Testimonial; index: number }> = ({ testimonial, index }) => {
  const color = colorForEmail(testimonial.name);
  const initial = initialFor(testimonial.name, testimonial.name);

  return (
    <div
      className="animate-testimonial-in basis-full sm:basis-[calc(50%-0.5rem)] lg:basis-[calc(33.333%-0.667rem)] grow-0 shrink-0"
      style={{ animationDelay: `${(index % 6) * 80}ms` }}
    >
      <div className="group relative h-full flex flex-col w-full rounded-xl bg-white border border-gray-200 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-gray-300">
        <div className="h-1" style={{ backgroundColor: color }} />

        <div className="p-5 flex-1 flex flex-col">
          <div className="w-full flex mb-3 items-center">
            {testimonial.avatarUrl ? (
              <img
                height="44"
                width="44"
                className="h-11 w-11 shrink-0 rounded-full object-cover border border-gray-200 transition-transform duration-300 group-hover:scale-110"
                src={testimonial.avatarUrl}
                alt={testimonial.name}
              />
            ) : (
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-white transition-transform duration-300 group-hover:scale-110"
                style={{ backgroundColor: color }}
              >
                {initial}
              </div>
            )}
            <div className="flex-grow pl-3 min-w-0">
              <h6
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                className="font-semibold text-base text-gray-900 truncate"
              >
                {testimonial.name}
              </h6>
              <p className="text-xs text-gray-400">Google review</p>
            </div>
          </div>

          <StarRow rating={testimonial.rating} />

          {testimonial.content ? (
            <p className="mt-2.5 text-sm mob:text-[15px] leading-relaxed text-gray-700">{testimonial.content}</p>
          ) : (
            <p className="mt-2.5 text-sm italic text-gray-400">
              Rated {testimonial.rating} star{testimonial.rating === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const TestimonialsWall = ({ testimonials = [] }: TestimonialsWallProps) => {
  if (testimonials.length === 0) return null;

  return (
    <div className="min-w-screen flex items-center justify-center py-[50px] lg:py-[100px] bg-neutral-50">
      <div className="w-full px-5">
        <div className="w-full max-w-6xl mx-auto">
          <div className="text-center pb-8 mob:pb-10 lg:pb-12">
            <h2
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              className="font-bold text-2xl mob:text-3xl lg:text-4xl text-gray-900"
            >
              What people are saying
            </h2>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-gray-500">
              <MapPin className="h-3.5 w-3.5" />
              Straight from our Google reviews
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {testimonials.map((testimonial, i) => (
              <Card key={i} testimonial={testimonial} index={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestimonialsWall;
