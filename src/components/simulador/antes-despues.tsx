"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Comparador antes / después: las dos imágenes una encima de otra y una barra que se arrastra (ratón, dedo o
 * flechas del teclado). Las dos tienen la misma proporción (la imagen final conserva la de la foto).
 */
export function AntesDespues({
  antes,
  despues,
  ancho,
  alto,
  className,
  style,
}: {
  antes: string;
  despues: string;
  ancho: number;
  alto: number;
  className?: string;
  /** Tamaño fijo (para encajarlo en una pantalla sin scroll); sin él, ocupa el ancho con la proporción de la foto. */
  style?: CSSProperties;
}) {
  const [pos, setPos] = useState(50);
  const caja = useRef<HTMLDivElement>(null);
  const arrastrando = useRef(false);

  const mover = (clientX: number) => {
    const r = caja.current?.getBoundingClientRect();
    if (!r || !r.width) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  const abajo = (e: PointerEvent<HTMLDivElement>) => {
    arrastrando.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    mover(e.clientX);
  };
  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    const paso = e.shiftKey ? 10 : 2;
    if (e.key === "ArrowLeft") setPos((p) => Math.max(0, p - paso));
    else if (e.key === "ArrowRight") setPos((p) => Math.min(100, p + paso));
    else if (e.key === "Home") setPos(0);
    else if (e.key === "End") setPos(100);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={caja}
      className={cn(
        "relative touch-none select-none overflow-hidden rounded-2xl bg-navy-950 shadow-[0_30px_80px_-40px_rgb(6_26_46/0.6)]",
        !style && "w-full",
        className,
      )}
      style={style ?? { aspectRatio: `${ancho} / ${alto}` }}
      onPointerDown={abajo}
      onPointerMove={(e) => arrastrando.current && mover(e.clientX)}
      onPointerUp={() => (arrastrando.current = false)}
      onPointerCancel={() => (arrastrando.current = false)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- imágenes en memoria (data:), no pasan por next/image */}
      <img src={despues} alt="Tu baño con la mampara montada" className="absolute inset-0 size-full object-cover" draggable={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={antes} alt="Tu baño ahora" className="absolute inset-0 size-full object-cover" draggable={false} />
      </div>
      <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-navy-950/70 px-3 py-1 text-[13px] font-medium text-cream-100 [backdrop-filter:blur(8px)]">
        Antes
      </span>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-cream-100/85 px-3 py-1 text-[13px] font-medium text-navy-900 [backdrop-filter:blur(8px)]">
        Después
      </span>
      <div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-cream-50 shadow-[0_0_12px_rgb(0_0_0/0.35)]" style={{ left: `${pos}%` }} />
      <div
        role="slider"
        tabIndex={0}
        aria-label="Comparar antes y después"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        aria-valuetext={`${Math.round(pos)} % de la foto original`}
        onKeyDown={tecla}
        className="absolute top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-full border border-navy-900/10 bg-cream-50 text-navy-900 shadow-layered outline-none focus-visible:ring-4 focus-visible:ring-navy-700/40"
        style={{ left: `${pos}%` }}
      >
        <MoveHorizontal aria-hidden className="size-5" />
      </div>
    </div>
  );
}
