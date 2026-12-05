"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { ChatWidget } from "@/components/chat/chat-widget";
import { useSecciones, useWeb } from "@/components/site/web-provider";
import { whatsappLink } from "@/content/site";
import { cn } from "@/lib/utils";

/** Botones flotantes: WhatsApp abajo a la izquierda y asistente virtual abajo a la derecha (si no se ha apagado en el panel). */
export function FloatingActions() {
  const { site } = useWeb();
  const { chat } = useSecciones();
  const pathname = usePathname();
  // En la calculadora, en móvil y tablet, la barra inferior de precio ocupa ese
  // espacio y los botones taparían opciones: se muestran solo en escritorio.
  const inCalculator = pathname.startsWith("/presupuesto");
  // En el simulador (pantallas sin scroll con los botones abajo) taparían «Siguiente»: no se muestran (el WhatsApp
  // ya va en el resultado).
  const enSimulador = pathname.startsWith("/simulador");
  // En la portada, en móvil y tablet (<1024px), no tapan el hero: aparecen al bajar un poco, cuando la
  // zona «zona-sin-flotantes» del hero (su primera media pantalla) sale de la vista. Con IntersectionObserver
  // el estado es correcto también al volver atrás o al recargar con el scroll restaurado (Safari).
  const enPortada = pathname === "/";
  const [haBajado, setHaBajado] = useState(false);
  useEffect(() => {
    if (!enPortada) return;
    const zona = document.getElementById("zona-sin-flotantes");
    if (!zona || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setHaBajado(true));
      return () => cancelAnimationFrame(id);
    }
    // El observador avisa nada más empezar con el estado real (también tras volver a la portada).
    const io = new IntersectionObserver(([e]) => setHaBajado(!e.isIntersecting));
    io.observe(zona);
    return () => io.disconnect();
  }, [enPortada]);
  const ocultosEnHero = enPortada && !haBajado;
  // Solo por debajo de lg: en escritorio siempre se ven.
  const aparicion = cn(
    "transition-[opacity,transform,visibility] duration-300",
    ocultosEnHero && "max-lg:invisible max-lg:translate-y-4 max-lg:opacity-0",
  );

  return (
    <>
      <a
        href={whatsappLink("Hola, me gustaría pedir información sobre un trabajo de cristalería.", site.whatsapp)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escríbenos por WhatsApp"
        data-zona="flotante"
        className={cn(
          "fixed bottom-4 left-4 z-40 size-14 place-items-center rounded-full bg-whatsapp text-white shadow-[0_12px_30px_-10px_rgb(31_143_78/0.7)] hover:scale-105 sm:bottom-6 sm:left-6 print:hidden",
          enSimulador ? "hidden" : inCalculator ? "hidden lg:grid" : "grid",
          aparicion,
        )}
      >
        <MessageCircle aria-hidden className="size-6" />
      </a>
      {chat && (
        <div
          className={cn(
            "pointer-events-none fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6 land:bottom-4 land:right-4 print:hidden",
            enSimulador ? "hidden" : inCalculator && "hidden lg:block",
            aparicion,
          )}
        >
          <ChatWidget />
        </div>
      )}
    </>
  );
}
