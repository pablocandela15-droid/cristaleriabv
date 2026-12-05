import { Suspense } from "react";
import type { Metadata } from "next";
import { AvisoEstado } from "@/components/newsletter/aviso-estado";
import { Simulador } from "@/components/simulador/simulador";

export const metadata: Metadata = {
  title: "Así quedará tu baño · Simulador de mamparas",
  description:
    "Sube una foto de tu baño, elige una mampara de nuestro catálogo y mira cómo quedaría montada en tu ducha o bañera antes de decidirte.",
  alternates: { canonical: "/simulador" },
};

/**
 * Simulador «Así quedará tu baño» (edge function `web-simulador` del panel): un asistente por pasos a pantalla completa.
 * El componente lee ?foto= (la mampara que el cliente vio en el asistente), así que va dentro de <Suspense>.
 */
export default function SimuladorPage() {
  return (
    <Suspense
      fallback={
        <div className="container-site grid h-[calc(100dvh-77px)] min-h-[440px] place-items-center">
          <AvisoEstado tono="cargando" titulo="Preparando el simulador…" />
        </div>
      }
    >
      <Simulador />
    </Suspense>
  );
}
