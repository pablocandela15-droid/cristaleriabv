"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Calculator,
  Camera,
  Check,
  Download,
  ImageUp,
  Mail,
  LoaderCircle,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Sun,
  TriangleAlert,
  UserX,
} from "lucide-react";
import { AntesDespues } from "@/components/simulador/antes-despues";
import { AvisoEstado } from "@/components/newsletter/aviso-estado";
import { CtaButton, CtaLink } from "@/components/site/cta";
import { useSecciones, useWeb } from "@/components/site/web-provider";
import { whatsappLink } from "@/content/site";
import { cn } from "@/lib/utils";
import {
  cargarCatalogo,
  fotoDe,
  generar,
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

type Filtro = "todas" | "ducha" | "banera";

const ESTILO_PASO = "grid size-8 shrink-0 place-items-center rounded-full bg-navy-900 font-heading text-[15px] font-medium text-cream-100";

function Paso({ n, titulo, children, className }: { n: number; titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <section aria-labelledby={`paso-${n}`} className={cn("rounded-3xl border border-navy-900/10 bg-cream-50 p-5 sm:p-7", className)}>
      <h2 id={`paso-${n}`} className="flex items-center gap-3 text-xl font-medium sm:text-2xl">
        <span className={ESTILO_PASO}>{n}</span>
        {titulo}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Simulador() {
  const fotoInicial = useSearchParams().get("foto");
  const { site } = useWeb();
  const { presupuestos } = useSecciones();

  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const [errorCatalogo, setErrorCatalogo] = useState(false);
  const [foto, setFoto] = useState<FotoPreparada | null>(null);
  const [errorFoto, setErrorFoto] = useState<string | null>(null);
  const [leyendoFoto, setLeyendoFoto] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [modeloId, setModeloId] = useState<string | null>(null);
  const [fotoRefId, setFotoRefId] = useState<string | null>(null);
  const [acabado, setAcabado] = useState<string | null>(null);
  const [vidrio, setVidrio] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [generando, setGenerando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const zonaResultado = useRef<HTMLDivElement>(null);
  const cancelar = useRef<AbortController | null>(null);

  const elegirModelo = (m: ModeloMampara, fotoId?: string) => {
    const ref = m.fotos.find((f) => f.id === fotoId) ?? m.fotos[0];
    const { acabados, vidrios } = opcionesDe(m);
    setModeloId(m.id);
    setFotoRefId(ref.id);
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
        if (m) elegirModelo(m, fotoInicial ?? undefined);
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
  const fotoMuestra = modelo ? fotoDe(modelo, acabado, vidrio) : undefined;
  const paso = PASOS_ESPERA.filter((p) => segundos >= p.desde).at(-1)?.texto ?? PASOS_ESPERA[0].texto;

  async function leerArchivo(file: File | undefined) {
    if (!file) return;
    setErrorFoto(null);
    setLeyendoFoto(true);
    try {
      setFoto(await prepararFoto(file));
      setResultado(null);
      setError(null);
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

  async function montar() {
    if (!foto || !modelo || !acabado || !vidrio || generando) return;
    const fotoId = fotoDe(modelo, acabado, vidrio)?.id ?? fotoRefId;
    if (!fotoId) return;
    cancelar.current?.abort();
    const ac = new AbortController();
    cancelar.current = ac;
    setGenerando(true);
    setSegundos(0);
    setResultado(null);
    setError(null);
    requestAnimationFrame(() => zonaResultado.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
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

  if (errorCatalogo) {
    return (
      <AvisoEstado tono="error" titulo="No hemos podido cargar el simulador">
        <p>Recarga la página en un momento. Si sigue igual, escríbenos y te enseñamos modelos para tu baño.</p>
        <CtaLink href={whatsappLink("Hola, quería ver qué mampara me quedaría mejor en el baño.", site.whatsapp)} variant="whatsapp" icon={<MessageCircle />}>
          Escribir por WhatsApp
        </CtaLink>
      </AvisoEstado>
    );
  }
  if (!catalogo) return <AvisoEstado tono="cargando" titulo="Preparando el simulador…" />;
  if (!catalogo.activo) {
    return (
      <AvisoEstado tono="info" titulo="El simulador no está disponible ahora mismo">
        <p>Mándanos una foto de tu baño por WhatsApp y te aconsejamos la mampara que mejor le va, con su presupuesto.</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <CtaLink href={whatsappLink("Hola, os mando una foto de mi baño para ver qué mampara me recomendáis.", site.whatsapp)} variant="whatsapp" icon={<MessageCircle />}>
            Mandar foto por WhatsApp
          </CtaLink>
          <CtaLink href="/presupuesto?servicio=mamparas" variant="outline" icon={<Calculator />}>
            Calcular presupuesto
          </CtaLink>
        </div>
      </AvisoEstado>
    );
  }

  const listo = Boolean(foto && modelo && acabado && vidrio);
  const textoWhatsapp = modelo
    ? `Hola, he probado en vuestra web la mampara ${modelo.nombre} (${nombreAcabado(acabado ?? "")}, vidrio ${nombreVidrio(vidrio ?? "").toLowerCase()}) en la foto de mi baño y me gustaría un presupuesto.`
    : "Hola, me gustaría un presupuesto de mampara.";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-8">
      <div className="space-y-6">
        <Paso n={1} titulo="Sube una foto de tu baño">
          <input
            ref={input}
            type="file"
            accept="image/*,.heic,.heif"
            className="sr-only"
            id="foto-bano"
            onChange={(e) => void leerArchivo(e.target.files?.[0])}
          />
          {foto ? (
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- foto en memoria (data:) */}
              <img src={foto.dataUrl} alt="Tu foto" className="size-24 rounded-xl object-cover" />
              <div className="min-w-0 space-y-2">
                <p className="flex items-center gap-2 font-medium text-navy-900">
                  <Check aria-hidden className="size-4 text-whatsapp" /> Foto lista
                </p>
                <label
                  htmlFor="foto-bano"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-navy-900/15 px-4 text-[15px] text-navy-900 hover:bg-cream-100"
                >
                  <RefreshCw aria-hidden className="size-4" /> Cambiar foto
                </label>
              </div>
            </div>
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
                "flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
                arrastrando ? "border-navy-700 bg-navy-900/5" : "border-navy-900/20 hover:border-navy-900/40 hover:bg-cream-100",
              )}
            >
              {leyendoFoto ? (
                <LoaderCircle aria-hidden className="size-8 animate-spin text-navy-700" />
              ) : (
                <span className="grid size-14 place-items-center rounded-2xl bg-navy-900 text-cream-200">
                  <Camera aria-hidden className="size-6 sm:hidden" />
                  <ImageUp aria-hidden className="hidden size-6 sm:block" />
                </span>
              )}
              <span className="text-lg font-medium text-navy-900">
                <span className="sm:hidden">Hacer o elegir una foto</span>
                <span className="hidden sm:inline">Arrastra aquí la foto o elígela</span>
              </span>
              <span className="text-sm text-ink-soft">JPG, PNG, WebP o HEIC. No la guardamos.</span>
            </label>
          )}
          {errorFoto && (
            <p role="alert" className="mt-3 flex items-start gap-2 text-[15px] text-destructive">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {errorFoto}
            </p>
          )}
          <ul className="mt-5 grid gap-2.5 text-[14.5px] text-ink-soft sm:grid-cols-3">
            <li className="flex gap-2">
              <Camera aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-600" /> De frente, con toda la ducha o la bañera
            </li>
            <li className="flex gap-2">
              <Sun aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-600" /> Con buena luz, sin flash
            </li>
            <li className="flex gap-2">
              <UserX aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-600" /> Sin personas en la foto
            </li>
          </ul>
        </Paso>

        <Paso n={2} titulo="Elige la mampara">
          {hayBanera && hayDucha && (
            <div role="radiogroup" aria-label="Tipo" className="mb-4 flex flex-wrap gap-2">
              {(
                [
                  ["todas", "Todas"],
                  ["ducha", "Plato de ducha"],
                  ["banera", "Bañera"],
                ] as const
              ).map(([v, t]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={filtro === v}
                  onClick={() => setFiltro(v)}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-full border px-4 text-[15px] transition-colors",
                    filtro === v ? "border-navy-900 bg-navy-900 text-cream-100" : "border-navy-900/15 text-ink hover:border-navy-900/35",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <ul role="radiogroup" aria-label="Mampara" className="grid max-h-[560px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
            {visibles.map((m) => {
              const f = m.id === modeloId && fotoMuestra ? fotoMuestra : m.fotos[0];
              const activo = m.id === modeloId;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => elegirModelo(m)}
                    className={cn(
                      "group block w-full cursor-pointer overflow-hidden rounded-2xl border bg-white text-left transition-all",
                      activo ? "border-navy-900 ring-2 ring-navy-900" : "border-navy-900/10 hover:border-navy-900/30",
                    )}
                  >
                    <span className="relative block">
                      <Image
                        src={f.url}
                        alt={`Mampara ${m.nombre}`}
                        width={f.ancho ?? 300}
                        height={f.alto ?? 375}
                        unoptimized={f.url.startsWith("/conocimiento/")}
                        sizes="(min-width: 1024px) 160px, (min-width: 640px) 30vw, 45vw"
                        className="aspect-[4/5] h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      {activo && (
                        <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-navy-900 text-cream-100">
                          <Check aria-hidden className="size-4" />
                        </span>
                      )}
                    </span>
                    <span className="block px-3 py-2.5">
                      <span className="block text-[15px] font-medium leading-snug text-navy-900">{m.nombre}</span>
                      <span className="mt-0.5 block text-[13px] text-ink-soft">{resumenModelo(m)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Paso>

        <Paso n={3} titulo="Acabado y cristal">
          {!modelo ? (
            <p className="text-[15px] text-ink-soft">Elige antes una mampara.</p>
          ) : (
            <div className="space-y-6">
              <fieldset>
                <legend className="text-[15px] font-medium text-navy-900">
                  Perfiles: <span className="font-normal text-ink-soft">{nombreAcabado(acabado ?? "")}</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-3">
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
                        acabado === a ? "border-navy-900 ring-2 ring-navy-900/20 ring-offset-2 ring-offset-cream-50" : "border-navy-900/15 hover:border-navy-900/40",
                      )}
                    >
                      <span className="size-8 rounded-full border border-black/10" style={{ background: MUESTRA_ACABADO[a] ?? "#ccc" }} />
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-[15px] font-medium text-navy-900">Cristal</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {opciones.vidrios.map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={vidrio === v}
                      onClick={() => setVidrio(v)}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-full border px-4 text-[15px] transition-colors",
                        vidrio === v ? "border-navy-900 bg-navy-900 text-cream-100" : "border-navy-900/15 text-ink hover:border-navy-900/35",
                      )}
                    >
                      {nombreVidrio(v)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="nota-simulador" className="text-[15px] font-medium text-navy-900">
                  ¿Algo que debamos saber? <span className="font-normal text-ink-soft">(opcional)</span>
                </label>
                <textarea
                  id="nota-simulador"
                  value={nota}
                  maxLength={MAX_NOTA}
                  onChange={(e) => setNota(e.target.value)}
                  rows={2}
                  placeholder="Por ejemplo: la puerta, que abra por la derecha"
                  className="mt-2 w-full resize-none rounded-xl border border-navy-900/15 bg-white px-4 py-3 text-[15px] outline-none placeholder:text-ink-soft/70 focus-visible:border-navy-700 focus-visible:ring-4 focus-visible:ring-navy-700/15"
                />
              </div>
            </div>
          )}
        </Paso>

        <CtaButton type="button" onClick={montar} disabled={!listo || generando} icon={generando ? <LoaderCircle className="animate-spin" /> : <Sparkles />} className="min-h-14 w-full text-base">
          {generando ? "Montando tu mampara…" : "Ver cómo queda en mi baño"}
        </CtaButton>
        {!listo && (
          <p className="-mt-3 text-center text-sm text-ink-soft">
            {!foto ? "Sube la foto de tu baño y elige una mampara." : "Elige la mampara, el acabado y el cristal."}
          </p>
        )}
      </div>

      <div ref={zonaResultado} className="scroll-mt-28 lg:sticky lg:top-28">
        <AnimatePresence mode="wait">
          {generando && foto ? (
            <motion.div key="cargando" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl bg-navy-950" style={{ aspectRatio: `${foto.ancho} / ${foto.alto}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={foto.dataUrl} alt="" className="absolute inset-0 size-full object-cover opacity-60 blur-[2px]" />
                <div aria-hidden className="simulador-barrido absolute inset-0" />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-navy-950/70 p-4 text-cream-100 [backdrop-filter:blur(14px)]">
                  <p role="status" className="flex items-center gap-3 font-medium">
                    <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin text-gold-300" /> {paso}
                  </p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-gold-300 transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(95, (segundos / 90) * 100)}%` }} />
                  </div>
                  <p className="mt-2 text-[13px] text-cream-200/80">Suele tardar entre 30 segundos y 2 minutos. No cierres esta página.</p>
                </div>
              </div>
            </motion.div>
          ) : resultado?.tipo === "ok" && foto ? (
            <motion.div key="ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <AntesDespues antes={foto.dataUrl} despues={resultado.imagen} ancho={foto.ancho} alto={foto.alto} />
              <p className="text-[15px] text-ink">
                <strong className="font-medium text-navy-900">{modelo?.nombre}</strong> · perfiles {nombreAcabado(resultado.acabado).toLowerCase()} · cristal{" "}
                {nombreVidrio(resultado.vidrio).toLowerCase()}
              </p>
              {resultado.aviso && (
                <p className="flex items-start gap-2 rounded-xl bg-gold-300/15 p-3 text-[14.5px] text-ink">
                  <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-gold-600" /> {resultado.aviso}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                {presupuestos ? (
                  <CtaLink href="/presupuesto?servicio=mamparas" icon={<Calculator />}>
                    Pedir presupuesto
                  </CtaLink>
                ) : (
                  <CtaLink href="/contacto" icon={<Mail />}>
                    Pedir presupuesto
                  </CtaLink>
                )}
                <CtaLink href={whatsappLink(textoWhatsapp, site.whatsapp)} variant="whatsapp" icon={<MessageCircle />}>
                  Hablar por WhatsApp
                </CtaLink>
                <a
                  href={resultado.imagen}
                  download={`mi-bano-${(modelo?.nombre ?? "mampara").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.jpg`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-navy-900/15 bg-cream-50/70 px-5 text-[15px] font-medium text-navy-900 hover:border-navy-900/35"
                >
                  <Download aria-hidden className="size-[18px]" /> Descargar
                </a>
              </div>
              <p className="text-[13px] leading-relaxed text-ink-soft">
                Imagen orientativa creada con inteligencia artificial a partir de tu foto. Las medidas, la apertura y los detalles
                definitivos se confirman en la visita técnica. Prueba otro acabado o modelo cambiándolo a la izquierda.
              </p>
            </motion.div>
          ) : resultado && resultado.tipo !== "ok" ? (
            <motion.div key="aviso" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <AvisoEstado tono={resultado.tipo === "rechazada" ? "error" : "info"} titulo={resultado.tipo === "rechazada" ? "Necesitamos otra foto" : "Ahora mismo no se puede"}>
                <p>{resultado.mensaje}</p>
                {resultado.tipo === "rechazada" ? (
                  <label htmlFor="foto-bano" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-4 font-medium text-cream-100">
                    <Camera aria-hidden className="size-4" /> Subir otra foto
                  </label>
                ) : (
                  <CtaLink href={whatsappLink("Hola, os mando una foto de mi baño para ver qué mampara me recomendáis.", site.whatsapp)} variant="whatsapp" icon={<MessageCircle />}>
                    Mandar foto por WhatsApp
                  </CtaLink>
                )}
              </AvisoEstado>
            </motion.div>
          ) : error ? (
            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <AvisoEstado tono="error" titulo="No ha salido bien">
                <p>{error}</p>
                <CtaButton type="button" onClick={montar} icon={<RefreshCw />}>
                  Probar otra vez
                </CtaButton>
              </AvisoEstado>
            </motion.div>
          ) : (
            <motion.div key="vacio" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Previa foto={foto} muestra={fotoMuestra?.url} nombre={modelo?.nombre} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Antes de generar: la foto del cliente (o un hueco) y la mampara elegida, para que vea qué va a pasar. */
function Previa({ foto, muestra, nombre }: { foto: FotoPreparada | null; muestra?: string; nombre?: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-navy-900/10 bg-cream-50">
      <div
        className="relative grid aspect-[4/3] max-h-[78vh] place-items-center bg-[linear-gradient(135deg,var(--color-cream-100),var(--color-cream-200))]"
        style={foto ? { aspectRatio: `${foto.ancho} / ${foto.alto}` } : undefined}
      >
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto.dataUrl} alt="Tu baño" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="px-8 text-center text-ink-soft">
            <Sparkles aria-hidden className="mx-auto size-8 text-gold-600" />
            <p className="mt-3 text-lg font-medium text-navy-900">Aquí verás tu baño con la mampara puesta</p>
            <p className="mt-1 text-[15px]">Con tu luz, tus azulejos y tu ducha: tal y como quedaría.</p>
          </div>
        )}
        {muestra && (
          <div className="absolute bottom-3 right-3 w-24 overflow-hidden rounded-xl border-2 border-cream-50 bg-white shadow-layered sm:w-28">
            <Image src={muestra} alt={nombre ? `Mampara ${nombre}` : "Mampara elegida"} width={160} height={200} unoptimized={muestra.startsWith("/conocimiento/")} className="aspect-[4/5] h-auto w-full object-cover" />
          </div>
        )}
      </div>
    </div>
  );
}
