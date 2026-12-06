import { BackendError, callFunction, isBackendConfigured } from "@/lib/backend";

/**
 * Simulador «Así quedará tu baño»: el cliente sube una foto de su baño, elige una mampara del catálogo y la edge
 * function `web-simulador` del panel le devuelve su propio baño con esa mampara montada (encendido, catálogos y límites
 * en Panel › Web › Simulador). La foto no se guarda en ningún sitio: va a la función y vuelve la imagen.
 */

export type FotoModelo = { id: string; url: string; color: string; vidrio: string; ancho: number | null; alto: number | null };

/** Foto de catálogo recreada en un color del que el catálogo no trae foto (la genera el panel una vez). */
export type VistaColor = { color: string; url: string; ancho: number | null; alto: number | null };

export type ModeloMampara = {
  id: string;
  nombre: string;
  coleccion: string;
  proveedor: string;
  apertura: string;
  configuracion: string;
  ubicacion: string;
  perfileria: string;
  a_medida: boolean;
  acabados: string[];
  vidrios: string[];
  fotos: FotoModelo[];
  vistas: VistaColor[];
};

export type Catalogo = { activo: boolean; modelos: ModeloMampara[] };

export type Resultado =
  | { tipo: "ok"; imagen: string; acabado: string; vidrio: string; aviso?: string }
  | { tipo: "aviso"; mensaje: string; motivo: string }
  | { tipo: "rechazada"; mensaje: string };

export const NOMBRE_ACABADO: Record<string, string> = {
  plata: "Plata",
  cromo: "Cromo brillo",
  negro: "Negro mate",
  blanco: "Blanco",
  oro: "Oro",
  terracota: "Terracota",
};

export const NOMBRE_VIDRIO: Record<string, string> = {
  transparente: "Transparente",
  satinado: "Mate (satinado)",
  acido: "Mate al ácido",
  acrilico: "Acrílico",
  imagik: "Decorado",
  wavy: "Ondulado",
  gris: "Gris ahumado",
};

/** Color de muestra de cada acabado (círculos para elegir). */
export const MUESTRA_ACABADO: Record<string, string> = {
  plata: "linear-gradient(135deg,#e9ecef,#aeb4ba)",
  cromo: "linear-gradient(135deg,#ffffff,#9aa3ab 55%,#eef1f3)",
  negro: "#1d1d1f",
  blanco: "#f7f7f5",
  oro: "linear-gradient(135deg,#e8cf95,#b58a3f)",
  terracota: "#a65a3f",
};

export const nombreAcabado = (a: string) => NOMBRE_ACABADO[a] ?? a;
export const nombreVidrio = (v: string) => NOMBRE_VIDRIO[v] ?? v;

const APERTURA: Record<string, string> = {
  corredera: "Corredera",
  abatible: "Abatible",
  plegable: "Plegable",
  fijo: "Panel fijo",
};

/** «Corredera · bañera» para la tarjeta del modelo. */
export function resumenModelo(m: Pick<ModeloMampara, "apertura" | "ubicacion">): string {
  const apertura = APERTURA[m.apertura] ?? (m.apertura ? m.apertura[0].toUpperCase() + m.apertura.slice(1) : "");
  const sitio = m.ubicacion === "banera" ? "Bañera" : "Plato de ducha";
  return [apertura, sitio].filter(Boolean).join(" · ");
}

/** Foto del modelo que mejor enseña ese acabado y vidrio (la primera si ninguna coincide). */
export function fotoDe(m: ModeloMampara, acabado?: string | null, vidrio?: string | null): FotoModelo | undefined {
  return (
    m.fotos.find((f) => f.color === acabado && f.vidrio === vidrio) ??
    m.fotos.find((f) => f.color === acabado) ??
    m.fotos[0]
  );
}

/** Lo que se enseña en el paso «Acabado»: la foto real en ese color; si no hay, la recreada; si tampoco, la que haya. */
export type Muestra = { clave: string; url: string; color: string; recreada: boolean };
export function muestraDe(m: ModeloMampara, acabado?: string | null, vidrio?: string | null): Muestra | undefined {
  const real = m.fotos.some((f) => f.color === acabado);
  const vista = !real && acabado ? m.vistas.find((v) => v.color === acabado) : undefined;
  if (vista) return { clave: `vista-${vista.color}`, url: vista.url, color: vista.color, recreada: true };
  const f = fotoDe(m, acabado, vidrio);
  return f ? { clave: f.id, url: f.url, color: f.color, recreada: false } : undefined;
}

/** Acabados y vidrios que se pueden elegir: los del modelo, y si no dice nada, los de sus fotos. */
export function opcionesDe(m: ModeloMampara): { acabados: string[]; vidrios: string[] } {
  const unicos = (xs: string[]) => [...new Set(xs.filter(Boolean))];
  return {
    acabados: unicos(m.acabados.length ? m.acabados : m.fotos.map((f) => f.color)),
    vidrios: unicos(m.vidrios.length ? m.vidrios : m.fotos.map((f) => f.vidrio)),
  };
}

/** El modelo que contiene esa foto del catálogo (la que el cliente vio en el asistente). */
/** Las fotos del catálogo se llamaban «profiltek-…»: los enlaces antiguos siguen encontrando su foto. */
const sinMarca = (id: string) => id.replace(/^profiltek-/, "");

/** El id de la foto del catálogo que corresponde a `fotoId` (también con el nombre antiguo, con la marca). */
export function idDeFoto(modelos: ModeloMampara[], fotoId: string | null): string | undefined {
  if (!fotoId) return undefined;
  const buscado = sinMarca(fotoId);
  for (const m of modelos) for (const f of m.fotos) if (f.id === fotoId || sinMarca(f.id) === buscado) return f.id;
  return undefined;
}

export function modeloDeFoto(modelos: ModeloMampara[], fotoId: string | null): ModeloMampara | undefined {
  const id = idDeFoto(modelos, fotoId);
  return id ? modelos.find((m) => m.fotos.some((f) => f.id === id)) : undefined;
}

const texto = (v: unknown) => (typeof v === "string" ? v : "");
const textos = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const numero = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Lee la respuesta de `catalogo` sin fiarse de su forma: lo que no encaje se descarta. */
export function leerCatalogo(data: unknown): Catalogo {
  const o = (data ?? {}) as { activo?: unknown; modelos?: unknown };
  const modelos = (Array.isArray(o.modelos) ? o.modelos : []).flatMap((x): ModeloMampara[] => {
    const m = (x ?? {}) as Record<string, unknown>;
    const fotos = (Array.isArray(m.fotos) ? m.fotos : []).flatMap((y): FotoModelo[] => {
      const f = (y ?? {}) as Record<string, unknown>;
      const id = texto(f.id);
      const url = texto(f.url);
      if (!id || !(url.startsWith("/") || url.startsWith("https://"))) return [];
      return [{ id, url, color: texto(f.color), vidrio: texto(f.vidrio), ancho: numero(f.ancho), alto: numero(f.alto) }];
    });
    const vistas = (Array.isArray(m.vistas) ? m.vistas : []).flatMap((y): VistaColor[] => {
      const v = (y ?? {}) as Record<string, unknown>;
      const color = texto(v.color);
      const url = texto(v.url);
      if (!color || !url.startsWith("https://")) return [];
      return [{ color, url, ancho: numero(v.ancho), alto: numero(v.alto) }];
    });
    const id = texto(m.id);
    if (!id || !fotos.length) return [];
    return [
      {
        id,
        nombre: texto(m.nombre) || id,
        coleccion: texto(m.coleccion),
        proveedor: texto(m.proveedor),
        apertura: texto(m.apertura),
        configuracion: texto(m.configuracion),
        ubicacion: texto(m.ubicacion),
        perfileria: texto(m.perfileria),
        a_medida: m.a_medida === true,
        acabados: textos(m.acabados),
        vidrios: textos(m.vidrios),
        fotos,
        vistas,
      },
    ];
  });
  return { activo: o.activo === true && modelos.length > 0, modelos };
}

export async function cargarCatalogo(signal?: AbortSignal): Promise<Catalogo> {
  if (!isBackendConfigured) return { activo: false, modelos: [] };
  return leerCatalogo(await callFunction<unknown>("web-simulador", { accion: "catalogo" }, signal));
}

/* ── Foto del cliente ─────────────────────────────────────────────────────── */

/** Lado mayor con el que se manda la foto: de sobra para la imagen final y la petición se queda en ~1 MB. */
export const LADO_MAXIMO = 2048;
export const LADO_MINIMO = 512;

export function tamanoReducido(ancho: number, alto: number, max = LADO_MAXIMO): { ancho: number; alto: number } {
  const f = Math.min(1, max / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * f), alto: Math.round(alto * f) };
}

export type FotoPreparada = { dataUrl: string; ancho: number; alto: number };

/** ¿Es una foto HEIC/HEIF (las del iPhone)? Por tipo o, si el navegador no lo da, por la extensión. */
export function esHeic(file: Pick<File, "type" | "name">): boolean {
  return /^image\/hei[cf](-sequence)?$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

/** ¿Se puede intentar abrir? Imágenes y HEIC (algunos navegadores lo pasan sin tipo). */
export function esImagen(file: Pick<File, "type" | "name">): boolean {
  return file.type.startsWith("image/") || esHeic(file) || /\.(jpe?g|png|webp|avif|gif)$/i.test(file.name);
}

/**
 * Abre la foto girada según su EXIF. Safari lee HEIC directamente; Chrome, Firefox y Edge no, así que una HEIC que el
 * navegador no sabe abrir se convierte a JPEG en el propio navegador (heic-to, se carga solo cuando hace falta).
 */
async function abrirFoto(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch (e) {
    if (!esHeic(file)) throw e;
  }
  const { heicTo } = await import("heic-to");
  const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
  return createImageBitmap(jpeg, { imageOrientation: "from-image" });
}

/**
 * Reduce la foto en el navegador (girada según su EXIF, como se ve en el móvil) y la pasa a JPEG. Así sube rápido aunque
 * venga de una cámara de 48 Mpx o en HEIC, y se quitan los datos EXIF (ubicación incluida) antes de mandarla.
 */
export async function prepararFoto(file: File): Promise<FotoPreparada> {
  if (!esImagen(file)) throw new Error("Elige una foto (JPG, PNG, WebP o HEIC).");
  let bitmap: ImageBitmap;
  try {
    bitmap = await abrirFoto(file);
  } catch {
    throw new Error("No podemos abrir esa foto. Prueba con otra o hazla en JPG.");
  }
  try {
    if (Math.min(bitmap.width, bitmap.height) < LADO_MINIMO) {
      throw new Error(`La foto es muy pequeña. Usa una de al menos ${LADO_MINIMO} píxeles por lado.`);
    }
    const { ancho, alto } = tamanoReducido(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No podemos preparar la foto en este navegador.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, ancho, alto);
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.9), ancho, alto };
  } finally {
    bitmap.close();
  }
}

/* ── Generar ──────────────────────────────────────────────────────────────── */

/** La función tarda de 30 s a 2 min; se corta a los 3 min por si algo se queda colgado. */
const ESPERA_MAXIMA_MS = 180_000;

export async function generar(
  p: { foto: FotoPreparada; fotoId: string; acabado: string; vidrio: string; nota: string },
  signal?: AbortSignal,
): Promise<Resultado> {
  const señal = signal ? AbortSignal.any([signal, AbortSignal.timeout(ESPERA_MAXIMA_MS)]) : AbortSignal.timeout(ESPERA_MAXIMA_MS);
  try {
    const r = await callFunction<Record<string, unknown>>(
      "web-simulador",
      {
        accion: "generar",
        foto: p.foto.dataUrl,
        ancho: p.foto.ancho,
        alto: p.foto.alto,
        foto_id: p.fotoId,
        acabado: p.acabado,
        vidrio: p.vidrio,
        nota: p.nota.trim(),
      },
      señal,
    );
    if (r.ok === false) {
      return { tipo: "aviso", motivo: texto(r.motivo), mensaje: texto(r.mensaje) || "El simulador no está disponible ahora mismo." };
    }
    const imagen = texto(r.imagen);
    if (!imagen.startsWith("data:image/")) throw new BackendError("No hemos podido montar la imagen. Prueba otra vez.");
    return { tipo: "ok", imagen, acabado: texto(r.acabado), vidrio: texto(r.vidrio), ...(texto(r.aviso) ? { aviso: texto(r.aviso) } : {}) };
  } catch (e) {
    if (e instanceof BackendError && e.status === 422) return { tipo: "rechazada", mensaje: e.message };
    if (e instanceof DOMException && e.name === "TimeoutError") {
      throw new BackendError("Está tardando demasiado. Prueba otra vez en un momento.");
    }
    throw e;
  }
}
