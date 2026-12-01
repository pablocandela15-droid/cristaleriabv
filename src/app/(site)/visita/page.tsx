import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { AvisoEstado } from "@/components/newsletter/aviso-estado";
import { ResponderCambioVisita } from "@/components/visitas/responder-cambio";

// El enlace lleva un código personal: fuera de buscadores y sin mandarlo como referente a otras webs.
export const metadata: Metadata = {
  title: "Tu visita técnica",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Enlace del WhatsApp en el que proponemos otra hora para la visita técnica: el cliente acepta o mantiene la suya. */
export default function VisitaPage() {
  return (
    <>
      <PageHeader eyebrow="Visita técnica" title={["Tu", { em: "visita" }, "técnica"]} />
      <section className="pb-16 sm:pb-24 lg:pb-28">
        <div className="container-site">
          <Suspense fallback={<AvisoEstado tono="cargando" titulo="Comprobando el enlace…" />}>
            <ResponderCambioVisita />
          </Suspense>
        </div>
      </section>
    </>
  );
}
