import { BadgeCheck, Calculator, Gem, MapPin } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { ArrowLink, CtaLink } from "@/components/site/cta";
import { IsoHouse } from "@/components/home/iso-house";

const trust = [
  { icon: BadgeCheck, label: "Garantía en todos los trabajos" },
  { icon: Gem, label: "Materiales de primera calidad" },
  { icon: MapPin, label: "Servicio en el Baix Vinalopó" },
];

/**
 * Hero: texto + edificio isométrico interactivo (estilo del render de Formis).
 * - Móvil en vertical: titular, texto corto y CTA; debajo el edificio, encogido para que quepa entero en la
 *   primera pantalla (su ancho sale de la altura visible, 100svh), y después el enlace a trabajos y las garantías.
 * - Móvil en horizontal y escritorio (≥1024px): dos columnas, texto a la izquierda y edificio a la derecha.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden pb-12 pt-5 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-16 land:pb-10 land:pt-4">
      <div
        aria-hidden
        className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_85%_75%_at_50%_40%,black,transparent)]"
      />
      <div aria-hidden className="absolute -right-24 top-24 -z-10 size-[22rem] rounded-full bg-cream-200/70 blur-3xl sm:size-[34rem]" />

      <div className="container-site grid grid-cols-1 items-center lg:grid-cols-[0.95fr_1.05fr] lg:grid-rows-[auto_auto] lg:gap-x-10 xl:gap-x-14 land:grid-cols-[1fr_minmax(0,auto)] land:grid-rows-[auto_auto] land:gap-x-6">
        <div className="max-w-2xl lg:col-start-1 lg:row-start-1 lg:max-w-none lg:self-end land:col-start-1 land:row-start-1 land:self-end">
          <TextReveal
            as="h1"
            parts={["Especialistas en", { em: "cristalería" }, "y aluminio"]}
            className="max-w-[14ch] text-[clamp(2rem,9.5vw,3.4rem)] font-medium leading-[1.03] sm:text-[clamp(3.2rem,8vw,4.4rem)] lg:text-[clamp(3.4rem,5.2vw,5rem)] land:text-[clamp(1.9rem,5vw,2.75rem)]"
            delay={0.05}
          />

          <Reveal delay={0.3}>
            {/* En móvil, versión corta para dejar sitio al edificio en la primera pantalla */}
            <p className="mt-3 max-w-xl text-base leading-snug text-ink-soft sm:hidden land:hidden">
              Cristalería, mamparas, espejos y cerramientos en el Baix Vinalopó.
            </p>
            <p className="mt-6 hidden max-w-xl text-lg leading-relaxed text-ink-soft sm:block land:mt-3 land:block land:text-base">
              Soluciones profesionales en cristalería, mamparas, espejos y cerramientos para el Baix Vinalopó. Calidad
              garantizada y servicio personalizado.
            </p>
          </Reveal>

          <Reveal delay={0.4} className="mt-4 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center sm:gap-6 land:mt-4 land:flex-row land:items-center land:gap-5">
            <CtaLink href="/presupuesto" icon={<Calculator />} className="w-full sm:w-auto land:w-auto">
              Calcular presupuesto
            </CtaLink>
            <span className="hidden sm:inline-flex land:inline-flex">
              <ArrowLink href="/trabajos">Ver trabajos realizados</ArrowLink>
            </span>
          </Reveal>
        </div>

        <Reveal
          delay={0.15}
          y={24}
          className="mt-3 sm:mt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 land:col-start-2 land:row-span-2 land:row-start-1 land:mt-0"
        >
          {/* El ancho se limita por la altura de la pantalla para que el edificio quepa entero al cargar. */}
          <div className="mx-auto w-full max-w-[640px]">
            <IsoHouse className="mx-auto w-full max-w-[max(9rem,calc((100svh-21.5rem)*1.1))] sm:max-w-[calc((100svh-31rem)*1.1)] lg:max-w-none land:w-[calc((100svh-8rem)*1.1)] land:max-w-[calc((100svh-8rem)*1.1)]" />
          </div>
        </Reveal>

        <div className="max-w-2xl lg:col-start-1 lg:row-start-2 lg:max-w-none lg:self-start land:col-start-1 land:row-start-2 land:self-start">
          <Reveal delay={0.5}>
            <div className="mt-6 flex justify-center sm:hidden land:hidden">
              <ArrowLink href="/trabajos">Ver trabajos realizados</ArrowLink>
            </div>
            <ul className="mt-6 grid gap-3 border-t border-navy-900/10 pt-6 sm:mt-10 sm:flex sm:flex-wrap sm:gap-x-7 land:mt-5 land:pt-4">
              {trust.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-[15px] text-ink">
                  <Icon aria-hidden className="size-[18px] shrink-0 text-gold-600" />
                  {label}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
