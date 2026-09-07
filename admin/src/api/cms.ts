import { api } from '@/api/client'
import type { FAQ, HeroSlide, Testimonial } from '@/types/api'

// --- Hero Slides ---

export interface HeroSlideInput {
  title: string
  subtitle: string
  imageUrl: string
  videoUrl: string
  mobileVideoUrl: string
  linkUrl: string
  linkText: string
  isActive: boolean
}

export const heroApi = {
  list: () => api.get<HeroSlide[]>('/cms/hero'),
  get: (id: number) => api.get<HeroSlide>(`/cms/hero/${id}`),
  create: (input: HeroSlideInput) => api.post<HeroSlide>('/cms/hero', input),
  update: (id: number, input: HeroSlideInput) => api.put<HeroSlide>(`/cms/hero/${id}`, input),
  remove: (id: number) => api.del<{ success: boolean }>(`/cms/hero/${id}`),
  reorder: (id: number, order: number) => api.put<{ success: boolean }>(`/cms/hero/${id}/order`, { order }),
}

// --- FAQ ---

export interface FAQInput {
  question: string
  answer: string
  isActive: boolean
}

export const faqApi = {
  list: () => api.get<FAQ[]>('/cms/faq'),
  get: (id: number) => api.get<FAQ>(`/cms/faq/${id}`),
  create: (input: FAQInput) => api.post<FAQ>('/cms/faq', input),
  update: (id: number, input: FAQInput) => api.put<FAQ>(`/cms/faq/${id}`, input),
  remove: (id: number) => api.del<{ success: boolean }>(`/cms/faq/${id}`),
  reorder: (id: number, order: number) => api.put<{ success: boolean }>(`/cms/faq/${id}/order`, { order }),
}

// --- Testimonials ---

export interface TestimonialInput {
  name: string
  content: string
  rating: number
  avatarUrl: string
  isActive: boolean
}

export const testimonialApi = {
  list: () => api.get<Testimonial[]>('/cms/testimonials'),
  get: (id: number) => api.get<Testimonial>(`/cms/testimonials/${id}`),
  create: (input: TestimonialInput) => api.post<Testimonial>('/cms/testimonials', input),
  update: (id: number, input: TestimonialInput) => api.put<Testimonial>(`/cms/testimonials/${id}`, input),
  remove: (id: number) => api.del<{ success: boolean }>(`/cms/testimonials/${id}`),
  reorder: (id: number, order: number) =>
    api.put<{ success: boolean }>(`/cms/testimonials/${id}/order`, { order }),
}
