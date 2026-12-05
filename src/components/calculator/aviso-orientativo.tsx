import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Aviso bien visible de que los precios de la calculadora son orientativos, aproximados y no vinculantes.
 * `tono="oscuro"` para ponerlo sobre el panel azul del precio.
 */
export function AvisoOrientativo({ tono = "claro", className }: { tono?: "claro" | "oscuro"; className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "flex gap-3 rounded-2xl border-l-4 p-4 text-[15px] leading-snug",
        tono === "claro"
          ? "border-gold-600 bg-gold-400/15 text-navy-900"
          : "border-gold-400 bg-cream-100/10 text-cream-100",
        className,
      )}
    >
      <Info aria-hidden className={cn("mt-0.5 size-5 shrink-0", tono === "claro" ? "text-gold-700" : "text-gold-400")} />
      <p>
        <strong className="font-semibold">Precio orientativo y aproximado, no vinculante.</strong>{" "}
        El precio final depende de cada trabajo y se confirma siempre tras la visita técnica.
      </p>
    </div>
  );
}
