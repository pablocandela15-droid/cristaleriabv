import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import type { Zona } from "@/content/zonas";
import { cn } from "@/lib/utils";

/**
 * Enlaces a las páginas de cada población, en rejilla de tarjetas iguales
 * (2 columnas en móvil, 3 en tableta, 4 en escritorio): una etiqueta pequeña
 * («Cristalería en», «Mamparas en»…) y el nombre de la población debajo.
 */
export function ZonaLinks({ zonas, prefijo = "Cristalería en", className }: { zonas: Zona[]; prefijo?: string; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4", className)}>
      {zonas.map((z) => (
        <li key={z.slug} className="min-w-0">
          <Link
            href={`/cristaleria/${z.slug}`}
            className="group flex h-full min-h-14 items-center gap-2.5 rounded-xl border border-navy-900/10 bg-cream-50 px-3 py-2.5 transition-colors hover:border-navy-900/30 sm:gap-3 sm:px-4"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-navy-900 text-cream-200">
              <MapPin aria-hidden className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] uppercase leading-tight tracking-[0.08em] text-ink-soft">{prefijo}</span>
              <span className="block text-[15px] font-medium leading-snug text-navy-900">{z.name}</span>
            </span>
            <ArrowRight aria-hidden className="hidden size-4 shrink-0 text-navy-900 transition-transform group-hover:translate-x-0.5 sm:block" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
