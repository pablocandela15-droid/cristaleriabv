import { Reveal } from "@/components/motion/reveal";
import { TextReveal } from "@/components/motion/text-reveal";
import { IsoHouse } from "@/components/home/iso-house";

/**
 * Hero: texto + edificio isométrico interactivo (estilo del render de Formis).
 * - Móvil en vertical: titular y texto; debajo el edificio, encogido
 *   para que quepa entero en la primera pantalla (su ancho sale de la altura visible, 100svh).
 * - Móvil en horizontal y escritorio (≥1024px): dos columnas, texto a la izquierda y edificio a la derecha.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden pb-12 pt-5 sm:pb-16 sm:pt-12 lg:pb-20 lg:pt-16 land:pb-10 land:pt-4">
      <div
        aria-hidden
        className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_85%_75%_at_50%_40%,black,transparent)]"
      />
      {/* Mientras esta zona se vea, en móvil no salen los botones flotantes (ver FloatingActions) */}
      <div id="zona-sin-flotantes" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[50svh]" />
      <div aria-hidden className="absolute -right-24 top-24 -z-10 size-[22rem] rounded-full bg-cream-200/70 blur-3xl sm:size-[34rem]" />

      <div className="container-site grid grid-cols-1 items-center lg:grid-cols-[0.95fr_1.05fr] lg:gap-x-10 xl:gap-x-14 land:grid-cols-[1fr_minmax(0,auto)] land:gap-x-6">
        <div className="max-w-2xl lg:max-w-none">
          <TextReveal
            as="h1"
            parts={["Especialistas en", { em: "cristalería" }, "y", { em: "aluminio", className: "text-[#3d79b3]" }]}
            className="max-w-none text-[clamp(2rem,9.5vw,3.4rem)] sm:max-w-[14ch] font-medium leading-[1.03] sm:text-[clamp(3.2rem,8vw,4.4rem)] lg:text-[clamp(3.4rem,5.2vw,5rem)] land:text-[clamp(1.9rem,5vw,2.75rem)]"
            delay={0.05}
          />

          <Reveal delay={0.3}>
            <p className="mt-3 max-w-xl text-base leading-snug text-ink-soft sm:mt-6 sm:text-lg sm:leading-relaxed land:mt-3 land:text-base land:leading-snug">
              Cristalería en Crevillente con más de 30 años de experiencia en el Baix Vinalopó y Alicante: todo tipo de
              acristalamientos y soluciones de aluminio y PVC completas.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.15} y={24} className="mt-3 sm:mt-10 lg:mt-0 land:mt-0">
          {/* El ancho se limita por la altura de la pantalla para que el edificio quepa entero al cargar. */}
          <div className="mx-auto w-full max-w-[640px]">
            <IsoHouse
              className="mx-auto w-full land:w-[calc((100svh-8rem)*1.1)] land:max-w-[calc((100svh-8rem)*1.1)]"
              artClassName="w-full max-w-[max(8rem,calc((100svh-26.5rem)*1.1))] sm:max-w-[calc((100svh-26rem)*1.1)] lg:max-w-none land:max-w-none"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
