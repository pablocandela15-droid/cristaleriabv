import { Hero } from "@/components/home/hero";
import { ServicesMarquee } from "@/components/home/services-marquee";
import { About } from "@/components/home/about";
import { ServicesGrid } from "@/components/home/services-grid";
import { Process } from "@/components/home/process";
import { CalculatorBand } from "@/components/home/calculator-band";
import { WorksPreview } from "@/components/home/works-preview";
import { FaqSection } from "@/components/home/faq-section";
import { ContactCta } from "@/components/home/contact-cta";
import { obtenerWeb } from "@/lib/web/datos";
import { faqJsonLd, JsonLd } from "@/lib/seo/jsonld";

export default async function HomePage() {
  const web = await obtenerWeb();
  return (
    <>
      {web.faqs.length > 0 && <JsonLd data={faqJsonLd(web.faqs)} />}
      <Hero />
      <ServicesMarquee />
      <About />
      <ServicesGrid />
      <Process />
      <CalculatorBand />
      <WorksPreview works={web.featured} />
      {/* Todas las preguntas del panel (Web > Contenido), en su orden. */}
      <FaqSection items={web.faqs} />
      <ContactCta />
    </>
  );
}
