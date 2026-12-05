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
  // El HTML de la cabecera, el pie y estos botones se genera una vez para todas las páginas, sin saber en cuál
  // se está: si el primer pintado dependiera de la ruta, React se quedaría con las clases del servidor (no las
  // corrige al hidratar) y en la portada los botones salían arriba del todo. Por eso el primer pintado es igual
  // en todas las páginas (ocultos en móvil) y la ruta solo cuenta desde que la página está montada.
  const [montado, setMontado] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMontado(true));
    return () => cancelAnimationFrame(id);
  }, []);
  // En la calculadora, en móvil y tablet, la barra inferior de precio ocupa ese
  // espacio y los botones taparían opciones: se muestran solo en escritorio.
  const inCalculator = pathname.startsWith("/presupuesto");
  // En el simulador (pantallas sin scroll con los botones abajo) taparían «Siguiente»: no se muestran (el WhatsApp
  // ya va en el resultado).
  const enSimulador = pathname.startsWith("/simulador");
  // En la portada, en móvil y tablet (<1024px), no tapan el hero: aparecen al bajar, cuando la zona
  // «zona-sin-flotantes» del hero (su primera media pantalla) ha salido por arriba.
  // Se mide la zona en cada scroll buscándola de nuevo en la página, sin guardar el elemento: antes un
  // IntersectionObserver se quedaba vigilando un hero que React ya había sustituido (al volver a la portada
  // o al terminar de cargar), lo daba por «fuera de la vista» y en el iPhone los botones salían arriba del todo.
  const enPortada = pathname === "/";
  const [haBajado, setHaBajado] = useState(false);
  useEffect(() => {
    if (!enPortada) return;
    const medir = () => {
      const zona = document.getElementById("zona-sin-flotantes");
      // Sin zona todavía (la portada aún se está pintando): se decide por lo bajado, media pantalla.
      const fuera = zona ? zona.getBoundingClientRect().bottom <= 0 : window.scrollY > window.innerHeight / 2;
      setHaBajado(fuera);
    };
    medir();
    // Repasos al cargar: el hero puede terminar de pintarse o Safari restaurar el scroll sin evento.
    const repasos = [100, 400, 1200].map((ms) => window.setTimeout(medir, ms));
    window.addEventListener("scroll", medir, { passive: true });
    window.addEventListener("resize", medir);
    window.addEventListener("pageshow", medir);
    window.visualViewport?.addEventListener("resize", medir);
    return () => {
      repasos.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("scroll", medir);
      window.removeEventListener("resize", medir);
      window.removeEventListener("pageshow", medir);
      window.visualViewport?.removeEventListener("resize", medir);
    };
  }, [enPortada]);
  const ocultosEnHero = !montado || (enPortada && !haBajado);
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
          montado && enSimulador ? "hidden" : montado && inCalculator ? "hidden lg:grid" : "grid",
          aparicion,
        )}
      >
        <MessageCircle aria-hidden className="size-6" />
      </a>
      {chat && (
        <div
          className={cn(
            "pointer-events-none fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6 land:bottom-4 land:right-4 print:hidden",
            montado && enSimulador ? "hidden" : montado && inCalculator && "hidden lg:block",
            aparicion,
          )}
        >
          <ChatWidget />
        </div>
      )}
    </>
  );
}
