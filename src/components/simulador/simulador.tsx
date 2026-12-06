"use client";

import { useEffect, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode, type RefObject } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ImageUp,
  LoaderCircle,
  Mail,
  MessageCircle,
  PencilLine,
  RefreshCw,
  Sparkles,
  Sun,
  TriangleAlert,
  UserX,
} from "lucide-react";
import { AntesDespues } from "@/components/simulador/antes-despues";
import { AvisoEstado } from "@/components/newsletter/aviso-estado";
import { CtaLink } from "@/components/site/cta";
import { useSecciones, useWeb } from "@/components/site/web-provider";
import { whatsappLink } from "@/content/site";
import { cn } from "@/lib/utils";
import {
  cargarCatalogo,
  fotoDe,
  muestraDe,
  generar,
  idDeFoto,
  modeloDeFoto,
  MUESTRA_ACABADO,
  nombreAcabado,
  nombreVidrio,
  opcionesDe,
  prepararFoto,
  resumenModelo,
  type Catalogo,
  type FotoPreparada,
  type ModeloMampara,
  type Resultado,
} from "@/lib/simulador";

const MAX_NOTA = 200;

/** Mensajes mientras se monta la imagen (tarda de 30 s a 2 min): van pasando según el tiempo. */
const PASOS_ESPERA = [
  { desde: 0, texto: "Analizando tu baño…" },
  { desde: 8, texto: "Localizando la ducha y midiendo el hueco…" },
  { desde: 20, texto: "Montando la mampara a medida…" },
  { desde: 45, texto: "Ajustando reflejos, sombras y perfiles…" },
  { desde: 80, texto: "Últimos retoques: ya casi está…" },
];

const PASOS = ["Tu baño", "Mampara", "Acabado", "Resultado"] as const;
type Paso = 0 | 1 | 2 | 3;
type Filtro = "todas" | "ducha" | "banera";

/** Alto de la pantalla del asistente: toda la ventana menos la cabecera de la web (76 px + borde). */
const ALTO_PANTALLA = "h-[calc(100dvh-77px)] min-h-[440px]";

const BOTON =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-medium transition-all duration-300 ease-glass active:translate-y-px disabled:pointer-events-none disabled:opacity-40";
const BOTON_PRINCIPAL = `${BOTON} bg-navy-900 text-cream-100 shadow-layered hover:bg-navy-800`;
const BOTON_SECUNDARIO = `${BOTON} border border-navy-900/15 bg-cream-50/80 text-navy-900 hover:border-navy-900/35`;
const CHIP = "min-h-10 cursor-pointer rounded-full border px-4 text-[14.5px] transition-colors";
const chip = (activo: boolean) =>
  cn(CHIP, activo ? "border-navy-900 bg-navy-900 text-cream-100" : "border-navy-900/15 bg-cream-50/70 text-ink hover:border-navy-900/35");
const EM = "font-serif font-normal italic text-navy-700";

/** Tamaño mayor con esa proporción que cabe en la caja (para que la foto se vea entera, sin recortar ni hacer scroll). */
function useEncajar(ref: RefObject<HTMLElement | null>, ancho: number, alto: number) {
  const [t, setT] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const f = Math.min(r.width / ancho, r.height / alto);
      setT({ width: Math.floor(ancho * f), height: Math.floor(alto * f) });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, ancho, alto]);
  return t;
}

/** Foto del cliente entera dentro de la zona disponible (con lo que se le ponga encima). */
function FotoEncajada({ foto, children, className }: { foto: FotoPreparada; children?: ReactNode; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const t = useEncajar(caja, foto.ancho, foto.alto);
  return (
    <div ref={caja} className={cn("grid size-full min-h-0 place-items-center", className)}>
      {t && (
        <div className="relative overflow-hidden rounded-2xl bg-navy-950 shadow-[0_30px_80px_-40px_rgb(6_26_46/0.6)]" style={t}>
          {/* eslint-disable-next-line @next/next/no-img-element -- foto en memoria (data:) */}
          <img src={foto.dataUrl} alt="Tu baño" className="absolute inset-0 size-full object-cover" />
          {children}
        </div>
      )}
    </div>
  );
}

function ResultadoEncajado({ foto, imagen }: { foto: FotoPreparada; imagen: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const t = useEncajar(caja, foto.ancho, foto.alto);
  return (
    <div ref={caja} className="grid size-full min-h-0 place-items-center">
      {t && <AntesDespues antes={foto.dataUrl} despues={imagen} ancho={foto.ancho} alto={foto.alto} style={t} />}
    </div>
  );
}

/** Barra de pasos: 1 · 2 · 3 · 4 con el nombre del actual. Los pasos ya hechos se pueden tocar para volver. */
function Progreso({ paso, alcanzado, bloqueado, onIr }: { paso: Paso; alcanzado: Paso; bloqueado: boolean; onIr: (p: Paso) => void }) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Pasos del simulador">
      {PASOS.map((nombre, i) => {
        const hecho = i < paso;
        const actual = i === paso;
        const puede = !bloqueado && i <= alcanzado && i !== paso && i !== 3;
        return (
          <li key={nombre} className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={!puede}
              onClick={() => onIr(i as Paso)}
              aria-current={actual ? "step" : undefined}
              aria-label={`Paso ${i + 1}: ${nombre}`}
              className={cn(
                "flex h-9 items-center gap-2 rounded-full text-[13.5px] font-medium transition-all duration-300 ease-glass disabled:cursor-default",
                actual ? "bg-navy-900 pl-1 pr-3.5 text-cream-100" : hecho ? "bg-navy-900/10 px-1 text-navy-900" : "bg-navy-900/5 px-1 text-ink-soft",
                puede && "cursor-pointer hover:bg-navy-900/20",
              )}
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full text-[13px]",
                  actual ? "bg-cream-100 text-navy-900" : hecho ? "bg-navy-900 text-cream-100" : "bg-transparent",
                )}
              >
                {hecho ? <Check aria-hidden className="size-3.5" /> : i + 1}
              </span>
              {actual && <span>{nombre}</span>}
            </button>
            {i < PASOS.length - 1 && <span aria-hidden className={cn("h-px w-3 sm:w-6", i < paso ? "bg-navy-900/40" : "bg-navy-900/15")} />}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Simulador «Así quedará tu baño» en cuatro pantallas (foto, mampara, acabado y resultado), cada una a pantalla completa
 * y sin scroll, con «Atrás» y «Siguiente» abajo al alcance del pulgar.
 */
export function Simulador() {
  const fotoInicial = useSearchParams().get("foto");
  const { site } = useWeb();
  const { presupuestos } = useSecciones();

  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [errorCatalogo, setErrorCatalogo] = useState(false);
  const [paso, setPaso] = useState<Paso>(0);
  const [alcanzado, setAlcanzado] = useState<Paso>(0);
  const [direccion, setDireccion] = useState(1);
  const [foto, setFoto] = useState<FotoPreparada | null>(null);
  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  const [leyendoFoto, setLeyendoFoto] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [modeloId, setModeloId] = useState<string | null>(null);
  const [acabado, setAcabado] = useState<string | null>(null);
  const [vidrio, setVidrio] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const [verNota, setVerNota] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [generando, setGenerando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const carrusel = useRef<HTMLUListElement>(null);
  const cancelar = useRef<AbortController | null>(null);

  const elegirModelo = (m: ModeloMampara, fotoId?: string) => {
    const ref = m.fotos.find((f) => f.id === fotoId) ?? m.fotos[0];
    const { acabados, vidrios } = opcionesDe(m);
    setModeloId(m.id);
    setAcabado(acabados.includes(ref.color) ? ref.color : (acabados[0] ?? ref.color));
    setVidrio(vidrios.includes(ref.vidrio) ? ref.vidrio : (vidrios[0] ?? ref.vidrio));
  };

  // Catálogo (encendido y modelos). Si se llega desde el asistente con ?foto=…, esa mampara queda elegida.
  useEffect(() => {
    const ac = new AbortController();
    cargarCatalogo(ac.signal)
      .then((c) => {
        setCatalogo(c);
        const m = modeloDeFoto(c.modelos, fotoInicial);
        if (m) elegirModelo(m, idDeFoto(c.modelos, fotoInicial));
      })
      .catch((e) => {
        if (!(e instanceof DOMException && e.name === "AbortError")) setErrorCatalogo(true);
      });
    return () => ac.abort();
    // Solo al entrar: el ?foto= inicial.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => cancelar.current?.abort(), []);

  useEffect(() => {
    if (!generando) return;
    const inicio = Date.now();
    const t = setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 1000);
    return () => clearInterval(t);
  }, [generando]);

  const modelos = catalogo?.modelos ?? [];
  const modelo = modelos.find((m) => m.id === modeloId) ?? null;
  const opciones = modelo ? opcionesDe(modelo) : { acabados: [], vidrios: [] };
  const hayBanera = modelos.some((m) => m.ubicacion === "banera");
  const hayDucha = modelos.some((m) => m.ubicacion !== "banera");
  const visibles = modelos.filter((m) => filtro === "todas" || (filtro === "banera" ? m.ubicacion === "banera" : m.ubicacion !== "banera"));
  const fotoMuestra = modelo ? muestraDe(modelo, acabado, vidrio) : undefined;
  /** No hay foto (ni real ni recreada) en el acabado elegido: se avisa debajo de los colores. */
  const otroColor = !!fotoMuestra && !!acabado && fotoMuestra.color !== acabado;
  const textoEspera = PASOS_ESPERA.filter((p) => segundos >= p.desde).at(-1)?.texto ?? PASOS_ESPERA[0].texto;

  function ir(p: Paso) {
    setDireccion(p > paso ? 1 : -1);
    setPaso(p);
    setAlcanzado((a) => (p > a ? p : a));
  }

  async function leerArchivo(file: File | undefined) {
    if (!file) return;
    setErrorFoto(null);
    setLeyendoFoto(true);
    try {
      setFoto(await prepararFoto(file));
      setResultado(null);
      setError(null);
      setAlcanzado((a) => (a > 2 ? 2 : a));
    } catch (e) {
      setErrorFoto(e instanceof Error ? e.message : "No hemos podido abrir la foto.");
    } finally {
      setLeyendoFoto(false);
      if (input.current) input.current.value = "";
    }
  }

  function soltar(e: DragEvent<HTMLElement>) {
    e.preventDefault();
    setArrastrando(false);
    void leerArchivo(e.dataTransfer.files?.[0]);
  }

  // Al entrar en «Mampara» (el carrusel se monta tras la animación del paso), la elegida queda a la vista.
  // Solo se mueve el carrusel: scrollIntoView movería también la página.
  const montarCarrusel = (lista: HTMLUListElement | null) => {
    carrusel.current = lista;
    if (!lista || !modeloId) return;
    const el = lista.querySelector<HTMLElement>(`[data-modelo="${CSS.escape(modeloId)}"]`);
    if (el) lista.scrollLeft = el.offsetLeft - (lista.clientWidth - el.clientWidth) / 2;
  };

  function moverCarrusel(sentido: number) {
    const el = carrusel.current;
    if (el) el.scrollBy({ left: sentido * el.clientWidth * 0.85, behavior: "smooth" });
  }

  async function montar() {
    if (!foto || !modelo || !acabado || !vidrio || generando) return;
    const fotoId = fotoDe(modelo, acabado, vidrio)?.id;
    if (!fotoId) return;
    cancelar.current?.abort();
    const ac = new AbortController();
    cancelar.current = ac;
    ir(3);
    setGenerando(true);
    setSegundos(0);
    setResultado(null);
    setError(null);
    try {
      setResultado(await generar({ foto, fotoId, acabado, vidrio, nota }, ac.signal));
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error && e.message ? e.message : "No hemos podido montar la imagen. Prueba otra vez.");
    } finally {
      if (cancelar.current === ac) {
        cancelar.current = null;
        setGenerando(false);
      }
    }
  }

  const whatsappFoto = whatsappLink("Hola, os mando una foto de mi baño para ver qué mampara me recomendáis.", site.whatsapp);

  if (errorCatalogo || !catalogo || !catalogo.activo) {
    return (
      <div className={cn(ALTO_PANTALLA, "container-site grid place-items-center py-8")}>
        {errorCatalogo ? (
          <AvisoEstado tono="error" titulo="No hemos podido cargar el simulador">
            <p>Recarga la página en un momento. Si sigue igual, escríbenos y te enseñamos modelos para tu baño.</p>
            <CtaLink href={whatsappFoto} variant="whatsapp" icon={<MessageCircle />}>
              Escribir por WhatsApp
            </CtaLink>
          </AvisoEstado>
        ) : !catalogo ? (
          <AvisoEstado tono="cargando" titulo="Preparando el simulador…" />
        ) : (
          <AvisoEstado tono="info" titulo="El simulador no está disponible ahora mismo">
            <p>Mándanos una foto de tu baño por WhatsApp y te aconsejamos la mampara que mejor le va, con su presupuesto.</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <CtaLink href={whatsappFoto} variant="whatsapp" icon={<MessageCircle />}>
                Mandar foto por WhatsApp
              </CtaLink>
              <CtaLink href="/presupuesto?servicio=mamparas" variant="outline" icon={<Calculator />}>
                Calcular presupuesto
              </CtaLink>
            </div>
          </AvisoEstado>
        )}
      </div>
    );
  }

  const textoWhatsapp = modelo
    ? `Hola, he probado en vuestra web la mampara ${modelo.nombre} (${nombreAcabado(acabado ?? "")}, vidrio ${nombreVidrio(vidrio ?? "").toLowerCase()}) en la foto de mi baño y me gustaría un presupuesto.`
    : "Hola, me gustaría un presupuesto de mampara.";

  const titulos: Record<Paso, { titulo: ReactNode; sub: string }> = {
    0: {
      titulo: (
        <>
          Sube una foto de <em className={EM}>tu baño</em>
        </>
      ),
      sub: "Te enseñamos la mampara montada en tu propia ducha.",
    },
    1: {
      titulo: (
        <>
          Elige la <em className={EM}>mampara</em>
        </>
      ),
      sub: "Desliza para ver todos los modelos.",
    },
    2: {
      titulo: (
        <>
          Acabado y <em className={EM}>cristal</em>
        </>
      ),
      sub: modelo ? `${modelo.nombre} · ${resumenModelo(modelo)}` : "",
    },
    3: {
      titulo: generando ? (
        <>
          Montando tu <em className={EM}>mampara</em>
        </>
      ) : (
        <>
          Así quedará <em className={EM}>tu baño</em>
        </>
      ),
      sub: generando
        ? "Suele tardar entre 30 segundos y 2 minutos."
        : resultado?.tipo === "ok" && modelo
          ? `${modelo.nombre} · perfiles ${nombreAcabado(resultado.acabado).toLowerCase()} · cristal ${nombreVidrio(resultado.vidrio).toLowerCase()}`
          : "",
    },
  };

  // ── Contenido de cada paso ─────────────────────────────────────────────────
  const contenido: Record<Paso, ReactNode> = {
    0: (
      <div className="flex size-full min-h-0 flex-col gap-3">
        {foto ? (
          <FotoEncajada foto={foto} className="flex-1">
            <label
              htmlFor="foto-bano"
              className="absolute bottom-3 left-1/2 inline-flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-navy-950/70 px-4 text-[14.5px] font-medium text-cream-100 [backdrop-filter:blur(12px)] hover:bg-navy-950/85"
            >
              <RefreshCw aria-hidden className="size-4" /> Cambiar foto
            </label>
          </FotoEncajada>
        ) : (
          <label
            htmlFor="foto-bano"
            onDragOver={(e) => {
              e.preventDefault();
              setArrastrando(true);
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={soltar}
            className={cn(
              "relative isolate flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border-2 border-dashed p-6 text-center transition-colors",
              arrastrando ? "border-navy-700 bg-navy-900/5" : "border-navy-900/20 bg-cream-50/70 hover:border-navy-900/40 hover:bg-cream-50",
            )}
          >
            <span aria-hidden className="bg-grid absolute inset-0 -z-10 opacity-60" />
            {leyendoFoto ? (
              <LoaderCircle aria-hidden className="size-10 animate-spin text-navy-700" />
            ) : (
              <span className="grid size-16 place-items-center rounded-2xl bg-navy-900 text-cream-200 shadow-layered">
                <Camera aria-hidden className="size-7 sm:hidden" />
                <ImageUp aria-hidden className="hidden size-7 sm:block" />
              </span>
            )}
            <span className="font-heading text-xl font-medium text-navy-900 sm:text-2xl">
              <span className="sm:hidden">Hacer o elegir una foto</span>
              <span className="hidden sm:inline">Arrastra aquí la foto o elígela</span>
            </span>
            <span className="text-sm text-ink-soft">JPG, PNG, WebP o HEIC del iPhone. No la guardamos.</span>
          </label>
        )}
        {errorFoto && (
          <p role="alert" className="flex shrink-0 items-start gap-2 text-[14.5px] text-destructive">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {errorFoto}
          </p>
        )}
        <ul className="grid shrink-0 grid-cols-3 gap-2 text-[12.5px] leading-snug text-ink-soft sm:text-[13.5px]">
          {(
            [
              [Camera, "De frente, toda la ducha"],
              [Sun, "Buena luz, sin flash"],
              [UserX, "Sin personas"],
            ] as const
          ).map(([Icono, t]) => (
            <li key={t} className="flex flex-col items-center justify-center gap-1 rounded-xl bg-cream-50/70 px-2 py-2 text-center sm:flex-row sm:gap-2">
              <Icono aria-hidden className="size-4 shrink-0 text-gold-600" /> {t}
            </li>
          ))}
        </ul>
      </div>
    ),
    1: (
      <div className="flex size-full min-h-0 flex-col gap-3">
        {hayBanera && hayDucha && (
          <div role="radiogroup" aria-label="Tipo" className="flex shrink-0 flex-wrap gap-2">
            {(
              [
                ["todas", "Todas"],
                ["ducha", "Plato de ducha"],
                ["banera", "Bañera"],
              ] as const
            ).map(([v, t]) => (
              <button key={v} type="button" role="radio" aria-checked={filtro === v} onClick={() => setFiltro(v)} className={chip(filtro === v)}>
                {t}
              </button>
            ))}
          </div>
        )}
        <div className="relative min-h-0 flex-1">
          <ul
            ref={montarCarrusel}
            role="radiogroup"
            aria-label="Mampara"
            className="flex h-full snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {visibles.map((m) => {
              const f = m.id === modeloId && fotoMuestra ? fotoMuestra : m.fotos[0];
              const activo = m.id === modeloId;
              return (
                <li key={m.id} data-modelo={m.id} className="h-full shrink-0 snap-center basis-[68%] sm:basis-[40%] lg:basis-[23%]">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => elegirModelo(m)}
                    className={cn(
                      "group relative flex size-full cursor-pointer flex-col overflow-hidden rounded-3xl border bg-white text-left transition-all duration-300 ease-glass",
                      activo ? "border-navy-900 ring-2 ring-inset ring-navy-900" : "border-navy-900/10 hover:border-navy-900/30",
                    )}
                  >
                    <span className="relative block min-h-0 flex-1 overflow-hidden">
                      <Image
                        src={f.url}
                        alt={`Mampara ${m.nombre}`}
                        fill
                        unoptimized={f.url.startsWith("/conocimiento/")}
                        sizes="(min-width: 1024px) 260px, (min-width: 640px) 40vw, 68vw"
                        className="object-cover transition-transform duration-700 ease-glass group-hover:scale-[1.04]"
                      />
                      <span
                        className={cn(
                          "absolute right-3 top-3 grid size-8 place-items-center rounded-full transition-all",
                          activo ? "bg-navy-900 text-cream-100" : "border-2 border-white/80 bg-black/15 text-transparent",
                        )}
                      >
                        <Check aria-hidden className="size-4" />
                      </span>
                    </span>
                    <span className="block shrink-0 px-4 py-3">
                      <span className="block font-heading text-lg font-medium leading-tight text-navy-900">{m.nombre}</span>
                      <span className="mt-0.5 block text-[13px] text-ink-soft">{resumenModelo(m)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => moverCarrusel(-1)}
            aria-label="Ver modelos anteriores"
            className="absolute left-2 top-1/2 hidden size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-navy-900/10 bg-cream-50/90 text-navy-900 shadow-layered hover:bg-cream-50 sm:grid"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => moverCarrusel(1)}
            aria-label="Ver más modelos"
            className="absolute right-2 top-1/2 hidden size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-navy-900/10 bg-cream-50/90 text-navy-900 shadow-layered hover:bg-cream-50 sm:grid"
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
    ),
    2: modelo ? (
      <div className="flex size-full min-h-0 flex-col gap-4 lg:flex-row lg:gap-8">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-navy-900/10 bg-white lg:basis-1/2">
          <AnimatePresence initial={false}>
            {fotoMuestra && (
              <motion.div
                key={fotoMuestra.clave}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                <Image
                  src={fotoMuestra.url}
                  alt={`Mampara ${modelo.nombre}`}
                  fill
                  unoptimized={fotoMuestra.url.startsWith("/conocimiento/") || fotoMuestra.recreada}
                  sizes="(min-width: 1024px) 45vw, 90vw"
                  className="object-contain"
                />
              </motion.div>
            )}
          </AnimatePresence>
          <span className="absolute bottom-3 left-3 rounded-full bg-navy-950/70 px-3 py-1 text-[12.5px] text-cream-100 [backdrop-filter:blur(8px)]">
            {fotoMuestra?.recreada
              ? `Recreación en ${nombreAcabado(fotoMuestra.color).toLowerCase()}`
              : otroColor && fotoMuestra
                ? `Foto de catálogo · ${nombreAcabado(fotoMuestra.color)}`
                : "Foto de catálogo"}
          </span>
        </div>
        <div className="flex shrink-0 flex-col gap-4 lg:basis-1/2 lg:justify-center lg:gap-6">
          <fieldset>
            <legend className="text-[14.5px] font-medium text-navy-900">
              Perfiles <span className="font-normal text-ink-soft">· {nombreAcabado(acabado ?? "")}</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {opciones.acabados.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={acabado === a}
                  aria-label={nombreAcabado(a)}
                  title={nombreAcabado(a)}
                  onClick={() => setAcabado(a)}
                  className={cn(
                    "grid size-11 cursor-pointer place-items-center rounded-full border-2 transition-all",
                    acabado === a ? "border-navy-900 ring-2 ring-navy-900/20 ring-offset-2 ring-offset-cream-100" : "border-navy-900/15 hover:border-navy-900/40",
                  )}
                >
                  <span className="size-8 rounded-full border border-black/10" style={{ background: MUESTRA_ACABADO[a] ?? "#ccc" }} />
                </button>
              ))}
            </div>
            {otroColor && fotoMuestra && acabado && (
              <p role="status" className="mt-2 text-[13px] leading-snug text-ink-soft">
                La foto es en {nombreAcabado(fotoMuestra.color).toLowerCase()}; en tu baño la montaremos en{" "}
                <strong className="font-medium text-navy-900">{nombreAcabado(acabado).toLowerCase()}</strong>.
              </p>
            )}
          </fieldset>
          <fieldset>
            <legend className="text-[14.5px] font-medium text-navy-900">Cristal</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {opciones.vidrios.map((v) => (
                <button key={v} type="button" aria-pressed={vidrio === v} onClick={() => setVidrio(v)} className={chip(vidrio === v)}>
                  {nombreVidrio(v)}
                </button>
              ))}
            </div>
          </fieldset>
          {verNota ? (
            <div>
              <label htmlFor="nota-simulador" className="text-[14.5px] font-medium text-navy-900">
                ¿Algo que debamos saber?
              </label>
              <input
                id="nota-simulador"
                value={nota}
                maxLength={MAX_NOTA}
                autoFocus
                onChange={(e) => setNota(e.target.value)}
                placeholder="Por ejemplo: que la puerta abra por la derecha"
                className="mt-2 min-h-11 w-full rounded-xl border border-navy-900/15 bg-white px-4 text-base outline-none placeholder:text-ink-soft/70 focus-visible:border-navy-700 focus-visible:ring-4 focus-visible:ring-navy-700/15"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setVerNota(true)}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 self-start text-[14.5px] text-navy-700 underline-offset-4 hover:underline"
            >
              <PencilLine aria-hidden className="size-4" /> Añadir una indicación (opcional)
            </button>
          )}
        </div>
      </div>
    ) : null,
    3: (
      <div className="flex size-full min-h-0 flex-col gap-2">
        {generando && foto ? (
          <FotoEncajada foto={foto} className="flex-1">
            <div aria-hidden className="absolute inset-0 bg-navy-950/35 backdrop-blur-[2px]" />
            <div aria-hidden className="simulador-barrido absolute inset-0" />
            <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/20 bg-navy-950/70 p-4 text-cream-100 [backdrop-filter:blur(14px)]">
              <p role="status" className="flex items-center gap-3 font-medium">
                <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin text-gold-300" /> {textoEspera}
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gold-300 transition-[width] duration-1000 ease-linear"
                  style={{ width: `${Math.min(95, (segundos / 90) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[12.5px] text-cream-200/80">No cierres esta página.</p>
            </div>
          </FotoEncajada>
        ) : resultado?.tipo === "ok" && foto ? (
          <>
            <div className="min-h-0 flex-1">
              <ResultadoEncajado foto={foto} imagen={resultado.imagen} />
            </div>
            {resultado.aviso && (
              <p className="flex shrink-0 items-start gap-2 rounded-xl bg-gold-300/15 px-3 py-2 text-[13.5px] text-ink">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-600" /> {resultado.aviso}
              </p>
            )}
            <p className="shrink-0 text-center text-[12px] leading-snug text-ink-soft">
              Imagen orientativa creada con IA a partir de tu foto. Medidas y detalles finales, en la visita técnica.
            </p>
          </>
        ) : (
          <div className="grid flex-1 place-items-center">
            {resultado && resultado.tipo !== "ok" ? (
              <AvisoEstado
                tono={resultado.tipo === "rechazada" ? "error" : "info"}
                titulo={resultado.tipo === "rechazada" ? "Necesitamos otra foto" : "Ahora mismo no se puede"}
              >
                <p>{resultado.mensaje}</p>
                {resultado.tipo === "rechazada" ? (
                  <button type="button" onClick={() => ir(0)} className={BOTON_PRINCIPAL}>
                    <Camera aria-hidden className="size-4" /> Subir otra foto
                  </button>
                ) : (
                  <CtaLink href={whatsappFoto} variant="whatsapp" icon={<MessageCircle />}>
                    Mandar foto por WhatsApp
                  </CtaLink>
                )}
              </AvisoEstado>
            ) : (
              <AvisoEstado tono="error" titulo="No ha salido bien">
                <p>{error ?? "No hemos podido montar la imagen. Prueba otra vez."}</p>
                <button type="button" onClick={montar} className={BOTON_PRINCIPAL}>
                  <RefreshCw aria-hidden className="size-4" /> Probar otra vez
                </button>
              </AvisoEstado>
            )}
          </div>
        )}
      </div>
    ),
  };

  // ── Botones de abajo ───────────────────────────────────────────────────────
  const atras =
    paso > 0 && !generando ? (
      <button type="button" onClick={() => ir((paso - 1) as Paso)} className={cn(BOTON_SECUNDARIO, "px-4")} aria-label={paso === 3 ? "Cambiar mampara o acabado" : "Atrás"}>
        <ArrowLeft aria-hidden className="size-[18px]" />
        <span className="hidden sm:inline">{paso === 3 ? "Probar otra" : "Atrás"}</span>
      </button>
    ) : null;
  const acciones: Record<Paso, ReactNode> = {
    0: (
      <button type="button" disabled={!foto} onClick={() => ir(1)} className={cn(BOTON_PRINCIPAL, "flex-1 sm:flex-none")}>
        {foto ? "Elegir la mampara" : "Sube tu foto para seguir"} <ArrowRight aria-hidden className="size-[18px]" />
      </button>
    ),
    1: (
      <button type="button" disabled={!modelo} onClick={() => ir(2)} className={cn(BOTON_PRINCIPAL, "min-w-0 flex-1 sm:flex-none")}>
        <span className="truncate">{modelo ? `Seguir con ${modelo.nombre}` : "Elige una mampara"}</span> <ArrowRight aria-hidden className="size-[18px] shrink-0" />
      </button>
    ),
    2: (
      <button type="button" disabled={!foto || !modelo || !acabado || !vidrio} onClick={montar} className={cn(BOTON_PRINCIPAL, "flex-1 sm:flex-none")}>
        <Sparkles aria-hidden className="size-[18px]" /> Ver cómo queda
      </button>
    ),
    3:
      resultado?.tipo === "ok" && !generando ? (
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
          <a
            href={resultado.imagen}
            download={`mi-bano-${(modelo?.nombre ?? "mampara").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`}
            className={cn(BOTON_SECUNDARIO, "px-3.5")}
            aria-label="Descargar la imagen"
            title="Descargar"
          >
            <Download aria-hidden className="size-[18px]" />
          </a>
          <a
            href={whatsappLink(textoWhatsapp, site.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(BOTON, "bg-whatsapp px-3.5 text-white shadow-layered hover:brightness-110 sm:px-5")}
            aria-label="Hablar por WhatsApp"
          >
            <MessageCircle aria-hidden className="size-[18px]" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
          <a href={presupuestos ? "/presupuesto?servicio=mamparas" : "/contacto"} className={cn(BOTON_PRINCIPAL, "min-w-0 flex-1 px-4 sm:flex-none")}>
            {presupuestos ? <Calculator aria-hidden className="size-[18px] shrink-0" /> : <Mail aria-hidden className="size-[18px] shrink-0" />}
            <span className="truncate">Pedir presupuesto</span>
          </a>
        </div>
      ) : null,
  };

  return (
    <div className={cn(ALTO_PANTALLA, "relative isolate overflow-hidden")}>
      <div aria-hidden className="bg-grid absolute inset-x-0 top-0 -z-10 h-64 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <input
        ref={input}
        type="file"
        accept="image/*,.heic,.heif"
        className="sr-only"
        id="foto-bano"
        onChange={(e) => void leerArchivo(e.target.files?.[0])}
      />
      <div className="container-site flex h-full flex-col gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:gap-4 sm:pb-5 sm:pt-5">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <Progreso paso={paso} alcanzado={alcanzado} bloqueado={generando} onIr={ir} />
          <span className="hidden text-[13px] text-ink-soft sm:block">
            Paso {paso + 1} de {PASOS.length}
          </span>
        </div>
        <div className="shrink-0">
          <h1 className="text-balance text-[clamp(1.55rem,4.2vw,2.6rem)] font-medium leading-[1.05]">{titulos[paso].titulo}</h1>
          {titulos[paso].sub && <p className="mt-1 text-[14px] text-ink-soft sm:text-base">{titulos[paso].sub}</p>}
        </div>

        <div className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait" initial={false} custom={direccion}>
            <motion.div
              key={paso}
              custom={direccion}
              initial={{ opacity: 0, x: direccion * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direccion * -40 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              {contenido[paso]}
            </motion.div>
          </AnimatePresence>
        </div>

        {(atras || acciones[paso]) && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-navy-900/10 pt-3 sm:pt-4">
            {atras ?? <span />}
            {acciones[paso]}
          </div>
        )}
      </div>
    </div>
  );
}
