import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { AvisoEstado } from "@/components/newsletter/aviso-estado";
import { Simulador } from "@/components/simulador/simulador";

export const metadata: Metadata = {
  title: "Así quedará tu baño · Simulador de mamparas",
  description:
    "Sube una foto de tu baño, elige una mampara de nuestro catálogo y mira cómo quedaría montada en tu ducha o bañera antes de decidirte.",
  alternates: { canonical: "/simulador" },
};

/**
 * Simulador «Así quedará tu baño» (edge function `web-simulador` del panel). El componente lee ?foto= (la mampara
 * que el cliente vio en el asistente), así que va dentro de <Suspense> y el resto de la página se prerenderiza.
 */
export default function SimuladorPage() {
  return (
    <>
      <PageHeader
        eyebrow="Simulador de mamparas"
        title={["Así quedará", { em: "tu baño" }]}
        intro="Sube una foto de tu ducha o bañera, elige la mampara y el acabado, y mira cómo quedaría montada en tu propio baño antes de decidirte."
        crumbs={[
          { href: "/servicios/mamparas", label: "Mamparas" },
          { href: "/simulador", label: "Simulador" },
        ]}
      />
      <section className="pb-16 sm:pb-24 lg:pb-28">
        <div className="container-site">
          <Suspense fallback={<AvisoEstado tono="cargando" titulo="Preparando el simulador…" />}>
            <Simulador />
          </Suspense>
        </div>
      </section>
    </>
  );
}
