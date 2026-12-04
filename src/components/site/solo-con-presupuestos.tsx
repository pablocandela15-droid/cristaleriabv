"use client";

import type { ReactNode } from "react";
import { useSecciones } from "@/components/site/web-provider";

/** Enseña lo de dentro solo si la sección de presupuestos está encendida en el panel. */
export function SoloConPresupuestos({ children }: { children: ReactNode }) {
  return useSecciones().presupuestos ? <>{children}</> : null;
}
