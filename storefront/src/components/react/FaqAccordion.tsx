import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import type { FAQ } from "@/lib/api"

interface FaqAccordionProps {
  faqs?: FAQ[];
}

// No fallback data — if the admin hasn't added any FAQs yet, this section
// simply doesn't render rather than showing fake placeholder content.
const FaqAccordion = ({ faqs = [] }: FaqAccordionProps) => {
  if (faqs.length === 0) return null;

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
