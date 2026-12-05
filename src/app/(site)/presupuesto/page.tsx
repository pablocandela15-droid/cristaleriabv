import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BadgeCheck, Clock, Ruler } from "lucide-react";
import { Calculator } from "@/components/calculator/calculator";
import { AvisoOrientativo } from "@/components/calculator/aviso-orientativo";
import { TextReveal } from "@/components/motion/text-reveal";
import { Reveal } from "@/components/motion/reveal";
import { obtenerWeb } from "@/lib/web/datos";

export const metadata: Metadata = {
  title: "Calculadora de presupuestos",
  description:
    "Calcula al momento un presupuesto orientativo para mamparas, espejos, cerramientos, aluminio, barandillas, armarios y cristal a medida en el Baix Vinalopó.",
  alternates: { canonical: "/presupuesto" },
};

export default async function PresupuestoPage() {
  // Sección de presupuestos apagada en el panel: quien llegue aquí (enlace guardado, buscador) va a Contacto.
  const { secciones } = await obtenerWeb();
  if (!secciones.presupuestos) redirect("/contacto");
  return (
    <div className="relative pb-28 lg:pb-24">
      <div aria-hidden className="bg-grid absolute inset-x-0 top-0 -z-10 h-[420px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <section className="container-site pb-8 pt-10 sm:pt-14 print:hidden">
        <Reveal>
          <span className="eyebrow">Presupuesto online</span>
        </Reveal>
        <TextReveal
          as="h1"
          parts={["Calcula tu", { em: "presupuesto" }, "orientativo"]}
          className="mt-4 max-w-[18ch] text-[clamp(2.4rem,5vw,4rem)] font-medium leading-[1.04]"
        />
        <Reveal delay={0.2}>
          <p className="mt-5 max-w-2xl text-lg text-ink-soft">
            Elige el tipo de trabajo, introduce las medidas y conoce un precio aproximado al instante. Todos los presupuestos
            están sujetos a confirmación tras la visita técnica.
          </p>
          {/* Las tres en una línea también en móvil (desde 320 px) */}
          <ul className="mt-6 flex flex-wrap gap-x-3 gap-y-2 text-xs text-ink min-[375px]:gap-x-3.5 min-[375px]:text-[13px] min-[400px]:gap-x-5 min-[400px]:text-sm sm:gap-x-6 sm:text-[15px]">
            <li className="flex items-center gap-1 whitespace-nowrap min-[375px]:gap-1.5 sm:gap-2">
              <Clock aria-hidden className="size-3.5 shrink-0 min-[375px]:size-4 text-gold-600" /> En 2 minutos
            </li>
            <li className="flex items-center gap-1 whitespace-nowrap min-[375px]:gap-1.5 sm:gap-2">
              <Ruler aria-hidden className="size-3.5 shrink-0 min-[375px]:size-4 text-gold-600" /> A tu medida
            </li>
            <li className="flex items-center gap-1 whitespace-nowrap min-[375px]:gap-1.5 sm:gap-2">
              <BadgeCheck aria-hidden className="size-3.5 shrink-0 min-[375px]:size-4 text-gold-600" /> Sin compromiso
            </li>
          </ul>
          <AvisoOrientativo className="mt-6 max-w-2xl" />
        </Reveal>
      </section>
      <section className="container-site">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-cream-50" />}>
          <Calculator />
        </Suspense>
        <AvisoOrientativo className="mt-10 max-w-3xl print:hidden" />
      </section>
    </div>
  );
}
