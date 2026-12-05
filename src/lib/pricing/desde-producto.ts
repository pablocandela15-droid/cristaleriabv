/**
 * Del chat al presupuesto: un producto que el chat ha enseñado en una foto (una
 * mampara de catálogo, o lo que se añada en el futuro) se convierte en la
 * calculadora ya configurada con él.
 *
 *  - La función web-chat del panel manda con cada foto su `producto`: los datos
 *    tal cual del catálogo (referencia, color, apertura, perfilería, medidas del
 *    modelo…) y las medidas que el cliente ha dicho en el chat. Sin precios.
 *  - Aquí se traducen a los campos de la calculadora (un traductor por
 *    categoría) y viajan en la dirección: /presupuesto?servicio=mamparas&ref=…
 *    &foto=…&c.ancho=120&c.acabadoPerfil=negro…
 *  - La calculadora los vuelve a leer y los sanea contra sus campos (opciones
 *    que existan, números dentro de rango), así que un enlace manipulado nunca
 *    mete nada que no se pueda elegir a mano. El precio lo calcula como siempre,
 *    con las tarifas del panel.
 *
 * Una categoría sin traductor también funciona: se abre la calculadora en ese
 * servicio con la referencia y la foto, y el cliente rellena el resto.
 *
 * Solo para la web (no es parte de los ficheros compartidos con el panel).
 */
import type { CategoryDef, CategoryId, FieldDef, Values } from "./categories";

/* ------------------------------------------------------------------ */
/* Producto que llega del chat                                        */
/* ------------------------------------------------------------------ */

export type MedidasProducto =
  | { tipo: "frontal"; min: number; max: number }
  | { tipo: "angular"; lado_min: number; lado_max: number }
  | { tipo: "angular_suma"; min: number; max: number };

export type ProductoChat = {
  categoria: string;
  /** Sin la marca del fabricante (ver `sinMarca`). */
  referencia: string;
  modelo?: string;
  coleccion?: string;
  color?: string;
  vidrio?: string;
  apertura?: string;
  configuracion?: string;
  ubicacion?: string;
  perfileria?: string;
  guia_inferior?: boolean;
  grosor_mm?: string;
  alto_mm?: number;
  medidas?: MedidasProducto;
  /** Lo que el cliente ha dicho en el chat, en mm. */
  pedido?: { anchos_mm: number[]; alto_mm?: number };
};

const texto = (v: unknown, max = 120) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const numero = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);

function leerMedidas(v: unknown): MedidasProducto | undefined {
  const m = v as Record<string, unknown> | null;
  if (!m || typeof m !== "object") return undefined;
  if (m.tipo === "angular") {
    const lado_min = numero(m.lado_min), lado_max = numero(m.lado_max);
    return lado_min && lado_max ? { tipo: "angular", lado_min, lado_max } : undefined;
  }
  if (m.tipo === "frontal" || m.tipo === "angular_suma") {
    const min = numero(m.min), max = numero(m.max);
    return min && max ? { tipo: m.tipo, min, max } : undefined;
  }
  return undefined;
}

/**
 * La marca del fabricante no se le enseña al cliente: «Profiltek · Salma SA-310» → «Salma SA-310».
 * Si solo hubiera marca, la referencia se queda vacía y el producto no sale.
 */
export function sinMarca(referencia: string | undefined, proveedor: string | undefined): string | undefined {
  if (!referencia) return undefined;
  if (!proveedor) return referencia;
  const escapada = proveedor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const limpia = referencia.replace(new RegExp(`^${escapada}(?=$|[\\s·\\-–—:|])\\s*(?:[·\\-–—:|]\\s*)?`, "i"), "").trim();
  return limpia || undefined;
}

/** Valida lo que llega del servidor: lo que no tenga la forma esperada se descarta. */
export function leerProducto(v: unknown): ProductoChat | undefined {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return undefined;
  const categoria = texto(o.categoria, 40);
  const referencia = sinMarca(texto(o.referencia, 160), texto(o.proveedor, 120));
  if (!categoria || !referencia) return undefined;
  const p: ProductoChat = { categoria, referencia };
  for (const k of ["modelo", "coleccion", "color", "vidrio", "apertura", "configuracion", "ubicacion", "perfileria", "grosor_mm"] as const) {
    const t = texto(o[k], 120);
    if (t) p[k] = t;
  }
  if (typeof o.guia_inferior === "boolean") p.guia_inferior = o.guia_inferior;
  const alto = numero(o.alto_mm);
  if (alto) p.alto_mm = alto;
  const medidas = leerMedidas(o.medidas);
  if (medidas) p.medidas = medidas;
  const pedido = o.pedido as Record<string, unknown> | null;
  if (pedido && typeof pedido === "object" && Array.isArray(pedido.anchos_mm)) {
    const anchos = pedido.anchos_mm.map(numero).filter((x): x is number => x !== undefined).slice(0, 2);
    const altoPedido = numero(pedido.alto_mm);
    if (anchos.length || altoPedido) p.pedido = { anchos_mm: anchos, ...(altoPedido ? { alto_mm: altoPedido } : {}) };
  }
  return p;
}

/* ------------------------------------------------------------------ */
/* Traductores: producto → campos de la calculadora                   */
/* ------------------------------------------------------------------ */

const cm = (mm: number | undefined) => (mm ? Math.round(mm / 10) : undefined);

const COLOR_PERFIL: Record<string, string> = { negro: "negro", blanco: "blanco", oro: "oro-cepillado", plata: "cromo", cromo: "cromo" };
const NOMBRE_COLOR: Record<string, string> = { plata: "plata", cromo: "cromo", negro: "negro", blanco: "blanco", oro: "oro", terracota: "terracota" };
const NOMBRE_VIDRIO: Record<string, string> = {
  transparente: "transparente", satinado: "satinado", wavy: "wavy (ondulado)", acrilico: "acrílico", acido: "al ácido", gris: "gris", imagik: "Imagik (decorado)",
};

function mamparas(p: ProductoChat): Values {
  const v: Values = {};
  const anchos = p.pedido?.anchos_mm ?? [];

  if (p.ubicacion === "banera") v.tipoMampara = "banera";
  else if (p.configuracion === "fijo") v.tipoMampara = "panel-fijo";
  else if (p.configuracion === "angular" || p.configuracion === "curva" || anchos.length === 2) v.tipoMampara = "esquina";
  else if (p.configuracion === "frontal") v.tipoMampara = "frontal";

  if (p.apertura === "corredera") v.composicion = "corredera";
  else if (p.apertura === "fija") v.composicion = "fijo";
  else if (v.tipoMampara === "esquina") v.composicion = "esquina-l";
  else if (p.apertura === "abatible" || p.apertura === "pivotante" || p.apertura === "plegable") v.composicion = "abatible";

  if (p.perfileria === "minima" || p.perfileria === "reducida") v.perfileria = "minima";
  else if (p.perfileria === "completa") v.perfileria = "completa";

  if (p.color && COLOR_PERFIL[p.color]) v.acabadoPerfil = COLOR_PERFIL[p.color];

  const grosores = (p.grosor_mm ?? "").match(/\d+/g)?.map(Number) ?? [];
  if (grosores.includes(8)) v.cristal = "templado-8mm";
  else if (grosores.includes(10)) v.cristal = "templado-10mm";
  else if (grosores.includes(6)) v.cristal = "templado-6mm";

  if (p.vidrio === "acido" || p.vidrio === "satinado") v.acabadoCristal = ["acido"];
  else if (p.vidrio === "imagik") v.acabadoCristal = ["serigrafia"];
  else v.acabadoCristal = [];

  const ancho = cm(anchos[0]);
  if (ancho) v.ancho = ancho;
  const alto = cm(p.pedido?.alto_mm) ?? cm(p.alto_mm);
  if (alto) v.alto = alto;

  // Lo que la calculadora no tiene como opción va a observaciones, para que no se pierda.
  const notas = [`Modelo elegido en el chat: ${p.referencia}${p.coleccion ? ` (${p.coleccion})` : ""}.`];
  const detalles: string[] = [];
  if (p.color) detalles.push(`acabado ${NOMBRE_COLOR[p.color] ?? p.color}`);
  if (p.vidrio) detalles.push(`vidrio ${NOMBRE_VIDRIO[p.vidrio] ?? p.vidrio}`);
  if (p.grosor_mm) detalles.push(`cristal de ${p.grosor_mm} mm`);
  if (detalles.length) notas.push(`Foto: ${detalles.join(", ")}.`);
  if (anchos.length === 2) notas.push(`Medidas que di en el chat: ${cm(anchos[0])} × ${cm(anchos[1])} cm.`);
  v.observaciones = notas.join(" ");
  return v;
}

/** Un traductor por categoría de la calculadora. Para un producto nuevo, basta con añadir el suyo. */
const TRADUCTORES: Partial<Record<CategoryId, (p: ProductoChat) => Values>> = { mamparas };

/* ------------------------------------------------------------------ */
/* Saneado contra los campos de la calculadora                        */
/* ------------------------------------------------------------------ */

function valorValido(f: FieldDef, v: unknown): Values[string] | undefined {
  switch (f.kind) {
    case "number": {
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) && n >= f.min && n <= f.max ? n : undefined;
    }
    case "chips":
    case "select":
      return typeof v === "string" && f.options.some((o) => o.value === v) ? v : undefined;
    case "multi": {
      const lista = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
      return [...new Set(lista.filter((x): x is string => typeof x === "string" && f.options.some((o) => o.value === x)))];
    }
    case "toggle":
      return v === true || v === "1" || v === "true" ? true : v === false || v === "0" || v === "false" ? false : undefined;
    case "text":
    case "textarea":
      return typeof v === "string" && v.trim() ? v.trim().slice(0, f.maxLength) : undefined;
  }
}

/** Solo campos que existen en la categoría, con opciones que se pueden elegir y números dentro de rango. */
export function sanearValores(def: CategoryDef, valores: Record<string, unknown>): Values {
  const out: Values = {};
  for (const f of def.sections.flatMap((s) => s.fields)) {
    if (!(f.id in valores)) continue;
    const v = valorValido(f, valores[f.id]);
    if (v !== undefined) out[f.id] = v;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Del chat a la dirección de la calculadora, y vuelta                 */
/* ------------------------------------------------------------------ */

type Categorias = Record<CategoryId, CategoryDef & { activo: boolean }>;

/** La categoría de la calculadora para un producto (por id o por servicio), si está visible. */
export function categoriaDeProducto(p: ProductoChat, categorias: Categorias): CategoryId | null {
  const id = (Object.keys(categorias) as CategoryId[]).find((k) => k === p.categoria || categorias[k].service === p.categoria);
  return id && categorias[id].activo ? id : null;
}

export function valoresDeProducto(p: ProductoChat, def: CategoryDef): Values {
  const t = TRADUCTORES[def.id as CategoryId];
  return t ? sanearValores(def, t(p)) : {};
}

/** Foto que se puede enseñar en la calculadora: las de la web o las del bucket público de fotos del panel. */
export function fotoValida(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  if (/^\/conocimiento\/[a-z0-9/_.-]+\.(webp|jpe?g|png|avif)$/i.test(url) && !url.includes("..")) return url;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" && u.hostname.endsWith(".supabase.co") && u.pathname.startsWith("/storage/v1/object/public/web-fotos/")) return u.href;
  } catch {
    // no es una URL
  }
  return undefined;
}

const PREFIJO = "c.";

/** /presupuesto con el producto cargado, o null si su categoría no está en la calculadora. */
export function urlPresupuesto(p: ProductoChat, foto: string | undefined, categorias: Categorias): string | null {
  const id = categoriaDeProducto(p, categorias);
  if (!id) return null;
  const q = new URLSearchParams({ servicio: id, ref: p.referencia });
  const f = fotoValida(foto);
  if (f) q.set("foto", f);
  for (const [k, v] of Object.entries(valoresDeProducto(p, categorias[id]))) {
    if (v === undefined || v === "") continue;
    q.set(PREFIJO + k, Array.isArray(v) ? v.join(",") : String(v));
  }
  return `/presupuesto?${q.toString()}`;
}

export type ProductoElegido = { referencia: string; foto?: string; valores: Values };

/** Lee de la dirección el producto que viene del chat (ya saneado), o null si no viene ninguno. */
export function productoDeUrl(params: URLSearchParams | { get(k: string): string | null; forEach(cb: (v: string, k: string) => void): void }, def: CategoryDef): ProductoElegido | null {
  const referencia = texto(params.get("ref"), 160);
  if (!referencia) return null;
  const crudos: Record<string, unknown> = {};
  params.forEach((v, k) => {
    if (k.startsWith(PREFIJO)) crudos[k.slice(PREFIJO.length)] = v;
  });
  return { referencia, foto: fotoValida(params.get("foto")), valores: sanearValores(def, crudos) };
}

/**
 * Precio orientativo del producto con las tarifas del panel: con el ancho que dijo el cliente o, si no lo dijo,
 * con el mínimo del modelo («desde»). null si no se puede calcular.
 */
export function precioDeProducto(
  p: ProductoChat, def: CategoryDef, precios: Parameters<CategoryDef["quote"]>[1],
): { total: number; desde: boolean; ancho?: number } | null {
  if (!TRADUCTORES[def.id as CategoryId]) return null;
  const valores = { ...def.defaults, ...valoresDeProducto(p, def) };
  let desde = false;
  if (valores.ancho === undefined) {
    // «Desde» con el ancho mínimo del modelo. En las de esquina el mínimo es de un solo lado y daría un precio irreal.
    const minimo = p.medidas && p.medidas.tipo !== "angular" ? p.medidas.min : undefined;
    const campo = def.sections.flatMap((s) => s.fields).find((f) => f.id === "ancho");
    if (!minimo || !campo || campo.kind !== "number") return null;
    valores.ancho = Math.min(campo.max, Math.max(campo.min, Math.round(minimo / 10)));
    desde = true;
  }
  const q = def.quote(valores, precios);
  return q.ready && q.total > 0 ? { total: q.total, desde, ancho: Number(valores.ancho) } : null;
}
