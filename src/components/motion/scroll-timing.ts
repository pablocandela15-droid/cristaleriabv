"use client";

import { useSyncExternalStore } from "react";

/**
 * Ajustes comunes de las apariciones al hacer scroll.
 * En móvil y tablet (<1024px) todo va en una columna: los retrasos pensados para escalonar columnas en
 * escritorio hacían que el texto apareciera tarde, cuando ya se había pasado por él. Allí se recortan.
 */
export const REVEAL_VIEWPORT = { once: true, margin: "0px 0px 8% 0px" } as const;
export const REVEAL_DURATION = 0.45;

const QUERY = "(max-width: 1023.98px)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** true en pantallas de menos de 1024px (en el servidor, false). */
export function useIsCompact() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** Retraso efectivo: en móvil, como mucho 0,1 s. */
export function useRevealDelay(delay: number) {
  const compact = useIsCompact();
  return compact ? Math.min(delay, 0.1) : delay;
}
