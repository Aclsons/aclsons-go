import React from 'react';

import { Swiper, SwiperSlide } from 'swiper/react';

import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import { Star } from 'lucide-react';
import type { Testimonial } from '@/lib/api';

// Fallback testimonials data (used if no testimonials provided)
const defaultTestimonials: Testimonial[] = [
  {
    customer_name: "Rajesh Kumar",
    review_text: "AC Lonappan Sons has been our trusted partner for over 10 years. The quality of their products is consistently excellent, and their customer service is outstanding. Highly recommended!",
    rating: 5,
    designation: "Store Owner, Kochi",
    avatar_url: "https://i.pravatar.cc/100?img=1"
  },
  {
    customer_name: "Priya Menon",
    review_text: "We have been using their rice and pulses for our restaurant for years. The freshness and quality are unmatched. Our customers always compliment the taste!",
    rating: 5,
    designation: "Restaurant Owner, Thrissur",
    avatar_url: "https://i.pravatar.cc/100?img=2"
  },
  {
    customer_name: "Suresh Nair",
    review_text: "The best quality grains at reasonable prices. Their delivery is always on time, and the packaging is excellent. A reliable brand for all our grocery needs.",
    rating: 5,
    designation: "Retail Customer, Ernakulam",
    avatar_url: "https://i.pravatar.cc/100?img=3"
  },
  {
    customer_name: "Lakshmi Pillai",
    review_text: "I have been buying from AC Lonappan Sons for my family for decades. Their tradition of quality and trust continues even after all these years. Simply the best!",
    rating: 5,
    designation: "Home Cook, Thrissur",
    avatar_url: "https://i.pravatar.cc/100?img=4"
  },
  {
    customer_name: "Anil Varma",
    review_text: "Excellent product range and great customer support. They helped us with custom packaging for our store. Very professional and reliable company.",
    rating: 5,
    designation: "Distributor, Calicut",
    avatar_url: "https://i.pravatar.cc/100?img=5"
  }
];

interface TestimonialsCarouselProps {
  testimonials?: Testimonial[];
}

const TestimonialsCarousel = ({ testimonials: providedTestimonials }: TestimonialsCarouselProps) => {
  const testimonials = providedTestimonials && providedTestimonials.length > 0 ? providedTestimonials : defaultTestimonials;
  return (
    <div className="min-w-screen flex items-center justify-center py-[50px] lg:py-[100px]">
      <div className="w-full px-5 text-gray-800">
        <div className="w-full max-w-6xl mx-auto">
          <h2 className="pb-3 mob:pb-6 md:pb-8 lg:pb-10 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
            What people are saying.
          </h2>
          <div className="">
            <Swiper
              modules={[Autoplay, Pagination, Navigation]}
              spaceBetween={10}
              centeredSlides={true}
              slidesPerView={1}
              loop={true}
              autoplay={{
                delay: 3000,
              }}
              breakpoints={{
                550: {
                  slidesPerView: 2,
                  spaceBetween: 10,
                },
                768: {
                  slidesPerView: 3,
                  spaceBetween: 20,
                },
                1300: {
                  slidesPerView: 3,
                  spaceBetween: 20,
                },
              }}
              className="w-full mb-5 h-full"
            >
              {testimonials.map((testimonial, i) => (
                <SwiperSlide key={i}>
                  <Card testimonial={testimonial} />
                </SwiperSlide>
              ))}
            </Swiper>

            <Swiper
              modules={[Autoplay, Pagination, Navigation]}
              spaceBetween={10}
              centeredSlides={true}
              slidesPerView={1}
              loop={true}
              autoplay={{
                delay: 3000,
                reverseDirection: true,
              }}
              breakpoints={{
                550: {
                  slidesPerView: 2,
                  spaceBetween: 10,
                },
                768: {
                  slidesPerView: 3,
                  spaceBetween: 20,
                },
                1300: {
                  slidesPerView: 3,
                  spaceBetween: 20,
                },
              }}
              className="w-full h-full"
            >
              {testimonials.map((testimonial, i) => (
                <SwiperSlide key={i}>
                  <Card testimonial={testimonial} />
                </SwiperSlide>
              ))}
            </Swiper>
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
