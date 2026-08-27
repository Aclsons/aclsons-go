import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import type { FAQ } from "@/lib/api"

// Fallback FAQ data (used if no FAQs provided)
const defaultData: FAQ[] = [
  {
    "question": "What products do you offer?",
    "answer": "We offer a diverse range of products including grains, pulses, spices, dry fruits, and other essential grocery items. Each product is carefully sourced, cleaned, and processed to ensure it meets our high-quality standards. From everyday staples like rice and flour to specialty items like dry fruits and spices, we strive to cater to all your cooking and dietary needs."
  },
  {
    "question": "How do you ensure product quality?",
    "answer": "Quality is at the core of our operations. We source raw grains and other materials from trusted and verified suppliers. Once sourced, every batch undergoes a rigorous cleaning and processing cycle to remove impurities and ensure uniform quality. Our advanced equipment and quality control team work together to maintain the highest standards before the products are packaged under our brand."
  },
  {
    "question": "Where are your products sourced from?",
    "answer": "We have established relationships with reliable suppliers and farmers across various regions known for their quality produce. By sourcing directly from these trusted partners, we ensure that only the freshest and highest-grade raw materials make their way to our processing facilities."
  },
  {
    "question": "Can I purchase your products in bulk?",
    "answer": "Yes, we welcome bulk orders and cater to retailers, distributors, and businesses looking for larger quantities. Whether you're stocking for a store or need a steady supply for your operations, we can provide customized bulk solutions. Reach out to us directly for pricing, packaging options, and delivery details."
  },
  {
    "question": "Do you offer custom packaging or private labeling?",
    "answer": "While we currently focus on selling products under our own brand, we are open to discussing custom packaging or private labeling requirements for bulk orders or specific partnerships. Please contact us with your specific needs, and we'll do our best to accommodate them."
  },
  {
    "question": "Where can I find your products?",
    "answer": "Our products are widely available in retail stores, supermarkets, and online platforms. You can check our store locator page for physical locations or browse our online store to order directly. If you have trouble finding a specific product, feel free to contact us for assistance."
  },
  {
    "question": "Are your products organic?",
    "answer": "While not all of our products are certified organic, we prioritize quality and freshness in everything we offer. We are also working towards expanding our organic product line to meet the growing demand for healthier and more natural options."
  },
  {
    "question": "How can I get in touch for inquiries or feedback?",
    "answer": "We would love to hear from you! For inquiries, feedback, or support, you can reach us via email, phone, or the contact form on our website. Your input helps us improve and serve you better, so don't hesitate to get in touch."
  },
  {
    "question": "Do you offer home delivery services?",
    "answer": "Yes, we provide convenient home delivery options. You can order through our online store or from our partner platforms, and we will ensure the products reach your doorstep in a timely manner. Availability may vary based on your location, so please check during checkout."
  },
  {
    "question": "What makes your brand different from others?",
    "answer": "Our dedication to quality and customer satisfaction sets us apart. Unlike others, we oversee every step of the process—from sourcing raw materials to cleaning, processing, and packaging. This hands-on approach ensures our products are of the highest quality, providing you with the freshness and reliability you deserve."
  }
]

interface FaqAccordionProps {
  faqs?: FAQ[];
}

const FaqAccordion = ({ faqs: providedFaqs }: FaqAccordionProps) => {
  const faqs = providedFaqs && providedFaqs.length > 0 ? providedFaqs : defaultData;

  return (
    <section className="px-[13px] py-10">
      <div className="max-w-screen-md mx-auto text-gray-800">
        <h2 className="pb-5 text-center font-bold text-xl mob:text-2xl lg:text-3xl text-red-500">
          FAQ
        </h2>

        <Accordion type="single" collapsible className="w-full">
          {faqs.map((item, index) => (
            <AccordionItem value={`item-${index}`} key={index}>
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

export default FaqAccordion;
