/**
 * Poblaciones con página propia («Cristalería en Elche»…), para las búsquedas
 * locales. Las distancias y el coste de desplazamiento salen de src/lib/travel.ts
 * (los mismos que usa la calculadora), así que nada aquí es inventado: si cambia
 * la política de desplazamiento, cambia también en estas páginas.
 */
import { towns, travelCost } from "@/lib/travel";

export type Zona = {
  slug: string;
  /** Nombre tal como aparece en `towns` (src/lib/travel.ts). */
  name: string;
  /** Nombre en valenciano, si es distinto (mucha gente busca así). */
  valenciano?: string;
  comarca: string;
  /** Pedanías o zonas de la misma población que también aparecen en `towns`. */
  incluye?: string[];
};

export const zonas: Zona[] = [
  { slug: "crevillente", name: "Crevillente", valenciano: "Crevillent", comarca: "Baix Vinalopó", incluye: ["El Realengo (Crevillente)", "San Felipe Neri (Crevillente)"] },
  { slug: "elche", name: "Elche", valenciano: "Elx", comarca: "Baix Vinalopó", incluye: ["Torrellano (Elche)", "El Altet (Elche)", "La Marina (Elche)"] },
  { slug: "santa-pola", name: "Santa Pola", comarca: "Baix Vinalopó", incluye: ["Gran Alacant (Santa Pola)"] },
  { slug: "alicante", name: "Alicante", valenciano: "Alacant", comarca: "l'Alacantí" },
  { slug: "san-juan-de-alicante", name: "San Juan de Alicante", valenciano: "Sant Joan d'Alacant", comarca: "l'Alacantí" },
  { slug: "san-vicente-del-raspeig", name: "San Vicente del Raspeig", valenciano: "Sant Vicent del Raspeig", comarca: "l'Alacantí" },
  { slug: "aspe", name: "Aspe", comarca: "Vinalopó Medio" },
  { slug: "novelda", name: "Novelda", comarca: "Vinalopó Medio" },
  { slug: "elda", name: "Elda", comarca: "Vinalopó Medio" },
  { slug: "albatera", name: "Albatera", comarca: "Vega Baja" },
  { slug: "catral", name: "Catral", comarca: "Vega Baja" },
  { slug: "orihuela", name: "Orihuela", valenciano: "Oriola", comarca: "Vega Baja" },
  { slug: "guardamar-del-segura", name: "Guardamar del Segura", comarca: "Vega Baja" },
  { slug: "torrevieja", name: "Torrevieja", comarca: "Vega Baja" },
  { slug: "murcia", name: "Murcia", comarca: "Región de Murcia" },
];

export const zonaBySlug = (slug: string) => zonas.find((z) => z.slug === slug);

/** Nombre con el valenciano entre paréntesis: «Elche (Elx)». */
export const nombreCompleto = (z: Zona) => (z.valenciano ? `${z.name} (${z.valenciano})` : z.name);

export type Desplazamiento = { km: number; coste: number; gratis: boolean };

/** Distancia por carretera y coste de la visita técnica a una población de `towns`. */
export function desplazamiento(nombre: string): Desplazamiento | null {
  const t = towns.find((x) => x.name === nombre);
  if (!t) return null;
  const coste = travelCost(t.km, t.free);
  return { km: t.km, coste, gratis: coste === 0 };
}

/** «a unos 11 km» o, si la población no está en la tabla de distancias, cadena vacía. */
export function aUnosKm(d: Desplazamiento | null) {
  return d ? `a unos ${Math.round(d.km)} km` : "";
}

/** Texto corto del desplazamiento: «gratis» o «10 € (11 km desde el taller)». */
export function textoDesplazamiento(d: Desplazamiento | null) {
  if (!d) return "según distancia (10 € por cada 10 km)";
  return d.gratis ? "gratis" : `${d.coste} € (unos ${Math.round(d.km)} km desde el taller)`;
}
