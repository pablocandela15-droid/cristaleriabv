"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Bot, FileText, Mic, Sparkles, Square, X } from "lucide-react";
import { callFunction, chatIA } from "@/lib/backend";
import { localAnswer } from "@/components/chat/local-answer";
import { registrar } from "@/lib/actividad";
import { useSecciones, useWeb } from "@/components/site/web-provider";
import { categoriaDeProducto, leerProducto, precioDeProducto, urlPresupuesto, type ProductoChat } from "@/lib/pricing/desde-producto";
import { usePricing } from "@/lib/pricing/use-pricing";
import { whatsappLink } from "@/content/site";
import { cn } from "@/lib/utils";
import { cargarCatalogo } from "@/lib/simulador";
import { useDictado } from "@/components/chat/use-dictado";

/**
 * Foto que manda `web-chat` cuando el cliente pide o describe una mampara. De un catálogo llega solo la foto (el
 * `alt` es para lectores de pantalla); de un book de Panel › Web › Fotos, también su título. `producto` (referencia,
 * acabados, medidas…) no se enseña: sirve para «Pedir presupuesto» con ese producto ya cargado en la calculadora.
 */
type FotoChat = { id: string; url: string; alt: string; titulo?: string; ancho?: number; alto?: number; producto?: ProductoChat };
type Msg = { role: "user" | "assistant"; content: string; fotos?: FotoChat[] };

const esFotoChat = (f: unknown): f is FotoChat => {
  const o = f as Partial<FotoChat> | null;
  return Boolean(o && typeof o.id === "string" && typeof o.url === "string" && typeof o.alt === "string" && (o.url.startsWith("/conocimiento/") || o.url.startsWith("https://")));
};

const SUGGESTIONS = [
  "¿Qué diferencia hay entre cristal templado y laminado?",
  "¿Cuánto cuesta una mampara a medida?",
  "¿La visita técnica tiene coste?",
  "¿Trabajáis fuera del Baix Vinalopó?",
];

const WELCOME: Msg = {
  role: "assistant",
  content:
    "¡Hola! Soy el asistente de Cristalería Baix Vinalopó. Pregúntame lo que quieras sobre cristales, mamparas, cerramientos o presupuestos.",
};

function newSessionId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

type RespuestaChat = { modo?: "ia" | "local"; reply?: string; motivo?: string; aviso?: string; fotos?: unknown };

/**
 * Las fotos de los catálogos (/conocimiento/…) ya son WebP pequeños: se sirven tal cual. Pasarlas por el optimizador
 * de Next las volvía a comprimir (y a veces a un tamaño menor), y se veían borrosas. Las de los books sí se optimizan.
 */
const sinOptimizar = (f: FotoChat) => f.url.startsWith("/conocimiento/");

/**
 * Fotos debajo de la respuesta: dos columnas a todo el ancho, todas con la misma forma (4:5, casi sin recortar: las
 * de catálogo son verticales o casi cuadradas); al tocar una, se ve entera y en grande.
 */
function FotosRespuesta({
  fotos, onAbrir, onCargada, presupuestoDe, onPresupuesto, enSimulador, onSimulador,
}: {
  fotos: FotoChat[];
  onAbrir: (f: FotoChat) => void;
  onCargada: () => void;
  presupuestoDe: (f: FotoChat) => string | null;
  onPresupuesto: () => void;
  /** Fotos del catálogo que se pueden probar en el simulador «Así quedará tu baño» (si está encendido). */
  enSimulador: Set<string>;
  onSimulador: () => void;
}) {
  return (
    <ul className="mt-2 grid w-full grid-cols-2 gap-2" aria-label="Fotos de ejemplo">
      {fotos.map((f) => (
        <li key={f.id} className="overflow-hidden rounded-xl border border-navy-900/8 bg-white">
          <button
            type="button"
            onClick={() => onAbrir(f)}
            className="block min-h-11 w-full cursor-zoom-in"
            aria-label={`Ver en grande: ${f.titulo ?? f.alt}`}
          >
            <Image
              src={f.url}
              alt={f.alt}
              width={f.ancho ?? 300}
              height={f.alto ?? 400}
              unoptimized={sinOptimizar(f)}
              sizes="(min-width: 640px) 180px, 50vw"
              onLoad={onCargada}
              className="aspect-[4/5] h-auto w-full object-cover"
            />
          </button>
          {f.titulo && <p className="px-2 py-1.5 text-[12.5px] leading-snug text-ink">{f.titulo}</p>}
          <BotonPresupuesto href={presupuestoDe(f)} onClick={onPresupuesto} compacto />
          <BotonSimulador fotoId={f.id} enSimulador={enSimulador} onClick={onSimulador} compacto />
        </li>
      ))}
    </ul>
  );
}

/** «Probar en mi baño»: abre el simulador con esa mampara elegida. Solo para fotos que admite (y si está encendido). */
function BotonSimulador({ fotoId, enSimulador, onClick, compacto }: { fotoId: string; enSimulador: Set<string>; onClick: () => void; compacto?: boolean }) {
  if (!enSimulador.has(fotoId)) return null;
  return (
    <Link
      href={`/simulador?foto=${encodeURIComponent(fotoId)}`}
      onClick={onClick}
      className={cn(
        "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 font-medium transition-colors",
        compacto
          ? "border-t border-navy-900/8 px-2 text-[13px] text-navy-700 hover:bg-cream-200/50"
          : "rounded-full border border-cream-200/40 px-5 text-sm text-cream-100 hover:bg-cream-200/10",
      )}
    >
      <Sparkles aria-hidden className="size-4 shrink-0" />
      Probar en mi baño
    </Link>
  );
}

/** «Pedir presupuesto» de una foto: lleva a la calculadora con ese producto ya cargado. Sin enlace, no se pinta. */
function BotonPresupuesto({ href, onClick, compacto, precio }: { href: string | null; onClick: () => void; compacto?: boolean; precio?: string }) {
  if (!href) return null;
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 font-medium transition-colors",
        compacto
          ? "border-t border-navy-900/8 px-2 text-[13px] text-navy-900 hover:bg-cream-200/50"
          : "rounded-full bg-cream-200 px-5 text-sm text-navy-900 hover:bg-cream-100",
      )}
    >
      <FileText aria-hidden className="size-4 shrink-0" />
      {compacto ? "Pedir presupuesto" : "Pedir presupuesto de esta"}
      {precio && <span className="font-normal opacity-75">· {precio}</span>}
    </Link>
  );
}

/** Texto del chat con los enlaces (https://…) clicables: el aviso lleva el WhatsApp de la oficina (wa.me). */
function ConEnlaces({ texto }: { texto: string }) {
  const partes = texto.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {partes.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="break-all font-medium underline underline-offset-2">
            {p.includes("wa.me/") ? "abrir WhatsApp" : p}
          </a>
        ) : (
          p
        ),
      )}
    </>
  );
}

/**
 * Asistente virtual. Con Supabase configurado pregunta a la edge function
 * `web-chat` del panel (IA, configurable en Panel › Web › Asistente). Si está
 * apagado, se pasa de un límite o falla, responde en local con las preguntas
 * frecuentes (las del panel si las hay), como antes.
 */
/**
 * Alto y posición de la parte visible de la pantalla (sin el teclado). En móvil el chat ocupa justo eso: en iOS el
 * teclado no encoge la página (ni con dvh), así que un panel fijo abajo quedaba tapado o desplazado al escribir. Con
 * visualViewport funciona igual en iOS (Safari) y Android (Chrome), que con el teclado abierto encogen solo la vista.
 */
function useVistaVisible(activo: boolean) {
  const [vista, setVista] = useState<{ alto: number; arriba: number } | null>(null);
  useEffect(() => {
    const vv = typeof window !== "undefined" ? window.visualViewport : null;
    if (!activo || !vv) return;
    let marco = 0;
    const medir = () => {
      cancelAnimationFrame(marco);
      marco = requestAnimationFrame(() => setVista({ alto: Math.round(vv.height), arriba: Math.round(vv.offsetTop) }));
    };
    medir();
    vv.addEventListener("resize", medir);
    vv.addEventListener("scroll", medir);
    return () => {
      cancelAnimationFrame(marco);
      vv.removeEventListener("resize", medir);
      vv.removeEventListener("scroll", medir);
    };
  }, [activo]);
  return activo ? vista : null;
}

/** ¿Pantalla de móvil? (por debajo de `sm`, donde el chat pasa a pantalla completa). */
function useEsMovil() {
  const [movil, setMovil] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639.98px)");
    const cambiar = () => setMovil(mq.matches);
    cambiar();
    mq.addEventListener("change", cambiar);
    return () => mq.removeEventListener("change", cambiar);
  }, []);
  return movil;
}

export function ChatWidget() {
  const web = useWeb();
  const { presupuestos } = useSecciones();
  const { precios, categorias } = usePricing();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fotoGrande, setFotoGrande] = useState<FotoChat | null>(null);
  // Fotos del catálogo que admite el simulador: se pregunta una vez, cuando el asistente enseña la primera foto.
  const [enSimulador, setEnSimulador] = useState<Set<string>>(() => new Set());
  const simuladorPedido = useRef(false);
  const sessionId = useRef<string>("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const movil = useEsMovil();
  const vista = useVistaVisible(open && movil);
  const dictado = useDictado({ texto: input, alCambiar: setInput, max: 600 });

  // Al cerrar el chat se deja de escuchar.
  useEffect(() => {
    if (!open) dictado.cancelar();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // En móvil, con el chat abierto, la página de detrás no se mueve (si no, iOS la desplaza al abrir el teclado y el
  // chat se queda descolocado).
  useEffect(() => {
    if (!open || !movil) return;
    const html = document.documentElement;
    const antes = { html: html.style.overflow, body: document.body.style.overflow, overscroll: html.style.overscrollBehavior };
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    return () => {
      html.style.overflow = antes.html;
      document.body.style.overflow = antes.body;
      html.style.overscrollBehavior = antes.overscroll;
    };
  }, [open, movil]);

  // Al abrirse o cerrarse el teclado cambia el alto: se sigue viendo el último mensaje.
  useEffect(() => {
    if (vista) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [vista?.alto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  // Actividad para Logs del panel: abrir, preguntar, responder y cerrar (nunca el texto de las preguntas).
  const abierto = useRef(false);
  useEffect(() => {
    if (open === abierto.current) return;
    abierto.current = open;
    registrar("chat", { accion: open ? "abrir" : "cerrar" });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // En pantallas táctiles no se enfoca solo: el teclado taparía medio chat nada más abrirlo.
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Con una foto en grande, Escape la cierra a ella primero.
      setFotoGrande((f) => {
        if (!f) setOpen(false);
        return null;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // «Pedir presupuesto» solo con la sección de presupuestos encendida y si el producto es de un servicio de la calculadora.
  const presupuestoDe = (f: FotoChat) => (presupuestos && f.producto ? urlPresupuesto(f.producto, f.url, categorias) : null);
  function precioDe(f: FotoChat) {
    const id = presupuestos && f.producto ? categoriaDeProducto(f.producto, categorias) : null;
    const p = id ? precioDeProducto(f.producto!, categorias[id], precios) : null;
    if (!p) return undefined;
    const importe = `${p.total.toLocaleString("es-ES")} €`;
    return p.desde ? `desde ${importe}` : `${importe} (${p.ancho} cm)`;
  }
  function alPedirPresupuesto() {
    registrar("chat", { accion: "presupuesto" });
    setFotoGrande(null);
    setOpen(false);
  }

  function alProbarEnSimulador() {
    registrar("chat", { accion: "simulador" });
    setFotoGrande(null);
    setOpen(false);
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    dictado.cancelar();
    dictado.borrarError();
    if (!sessionId.current) sessionId.current = newSessionId();
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    registrar("chat", { accion: "mensaje" });
    let reply = "";
    let aviso = "";
    let codigo = "local";
    let fotos: FotoChat[] = [];
    if (chatIA) {
      try {
        const vistas = next.flatMap((m) => m.fotos?.map((f) => f.id) ?? []).slice(-60);
        const res = await callFunction<RespuestaChat>(
          "web-chat",
          { messages: next.slice(-20).map(({ role, content: c }) => ({ role, content: c })), page: window.location.pathname, fotos_vistas: vistas },
          AbortSignal.timeout(30_000),
        );
        fotos = (Array.isArray(res.fotos) ? res.fotos : []).filter(esFotoChat).slice(0, 4)
          .map((f) => ({ ...f, producto: leerProducto(f.producto) }));
        if (fotos.length && !simuladorPedido.current) {
          simuladorPedido.current = true;
          cargarCatalogo(AbortSignal.timeout(15_000))
            .then((c) => c.activo && setEnSimulador(new Set(c.modelos.flatMap((m) => m.fotos.map((x) => x.id)))))
            .catch(() => {});
        }
        if (res.modo === "ia" && res.reply?.trim()) {
          reply = res.reply.trim();
          codigo = "ia";
        } else {
          codigo = `local:${res.motivo ?? "?"}`;
          aviso = res.aviso?.trim() ?? "";
        }
      } catch {
        codigo = "local:error";
      }
    }
    try {
      if (!reply) {
        await new Promise((r) => setTimeout(r, chatIA ? 0 : 450));
        reply = localAnswer(content, web);
        // Al llegar a un límite o si la IA falla: el mensaje de Panel › Web › Asistente (WhatsApp de la oficina).
        if (aviso && !reply.includes(aviso)) reply = `${reply}\n\n${aviso}`;
      }
      setMessages((m) => [...m, { role: "assistant", content: reply, ...(fotos.length ? { fotos } : {}) }]);
      registrar("chat", { accion: "respuesta", props: { codigo, ...(fotos.length ? { fotos: fotos.length } : {}) } });
    } catch {
      registrar("chat", { accion: "error", props: { codigo } });
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            `Vaya, ahora mismo no puedo responder. Si quieres, escríbenos por WhatsApp${web.site.phones[0] ? ` o llámanos al ${web.site.phones[0].display}` : ""} y te atendemos enseguida.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Asistente virtual"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            // Móvil: pantalla completa, del alto de la parte visible (sin teclado). Escritorio: panel abajo a la derecha.
            style={movil ? { top: vista?.arriba ?? 0, height: vista ? vista.alto : "100dvh" } : undefined}
            className="pointer-events-auto fixed inset-x-0 top-0 z-50 flex h-dvh flex-col overflow-hidden bg-cream-50 sm:inset-x-auto sm:top-auto sm:bottom-6 sm:right-6 sm:h-auto sm:max-h-[min(640px,calc(100dvh-3rem))] sm:w-[400px] sm:rounded-3xl sm:border sm:border-navy-900/10 sm:bg-cream-50/95 sm:shadow-[0_30px_80px_-30px_rgb(6_26_46/0.55)] sm:[backdrop-filter:blur(20px)]"
          >
            <header className="flex shrink-0 items-center gap-3 bg-navy-900 px-4 pb-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] text-cream-100 sm:pt-3.5">
              <span className="grid size-10 place-items-center rounded-full bg-cream-200/10 ring-1 ring-cream-200/25">
                <Image src="/brand/icon-512.png" alt="" width={28} height={28} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-[17px] leading-tight text-cream-100">Asistente virtual</p>
                <p className="text-xs text-cream-100/70">Dudas sobre cristales, mamparas y presupuestos</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Cerrar asistente"
                className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-cream-200/10"
              >
                <X className="size-5" />
              </button>
            </header>

            <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4" aria-live="polite">
              {messages.map((m, i) => (
                <div key={i} className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
                  <p
                    className={cn(
                      "max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed",
                      m.role === "user"
                        ? "rounded-br-md bg-navy-900 text-cream-100"
                        : "rounded-bl-md border border-navy-900/8 bg-white text-ink",
                    )}
                  >
                    <ConEnlaces texto={m.content} />
                  </p>
                  {m.fotos?.length ? (
                    <FotosRespuesta
                      fotos={m.fotos}
                      onAbrir={setFotoGrande}
                      presupuestoDe={presupuestoDe}
                      onPresupuesto={alPedirPresupuesto}
                      enSimulador={enSimulador}
                      onSimulador={alProbarEnSimulador}
                      // Las fotos llegan después del texto: al cargar la de la última respuesta, se baja hasta ellas.
                      onCargada={() => i === messages.length - 1 && listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" })}
                    />
                  ) : null}
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-1.5 px-1 text-ink-soft" aria-label="Escribiendo">
                  {[0, 1, 2].map((d) => (
                    <motion.span
                      key={d}
                      className="size-2 rounded-full bg-navy-700/50"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                      transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }}
                    />
                  ))}
                </div>
              )}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => void send(s)}
                      className="cursor-pointer rounded-full border border-navy-900/15 bg-cream-100 px-3 py-2 text-left text-[13px] text-navy-900 transition-colors hover:border-navy-900/35 hover:bg-cream-200/50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {fotoGrande && (
              <div
                className="absolute inset-0 z-10 flex flex-col bg-navy-900/95 p-3"
                role="dialog"
                aria-label={fotoGrande.titulo ?? "Foto en grande"}
                onClick={() => setFotoGrande(null)}
              >
                <button
                  type="button"
                  onClick={() => setFotoGrande(null)}
                  aria-label="Cerrar foto"
                  className="ml-auto grid size-10 cursor-pointer place-items-center rounded-full text-cream-100 hover:bg-cream-200/10"
                >
                  <X className="size-5" />
                </button>
                {/* Como mucho al doble de su tamaño: más grande, una foto de catálogo pequeña se vería borrosa. */}
                <div className="flex min-h-0 flex-1 items-center justify-center">
                  <Image
                    src={fotoGrande.url}
                    alt={fotoGrande.alt}
                    width={fotoGrande.ancho ?? 300}
                    height={fotoGrande.alto ?? 400}
                    unoptimized={sinOptimizar(fotoGrande)}
                    sizes="(min-width: 640px) 400px, 100vw"
                    style={{ maxWidth: fotoGrande.ancho ? `min(100%, ${fotoGrande.ancho * 2}px)` : "100%" }}
                    className="h-auto max-h-full w-full rounded-lg object-contain"
                  />
                </div>
                {fotoGrande.titulo && <p className="pt-2 text-center text-sm text-cream-100">{fotoGrande.titulo}</p>}
                {(presupuestoDe(fotoGrande) || enSimulador.has(fotoGrande.id)) && (
                  <div className="flex shrink-0 flex-wrap justify-center gap-2 pt-3 pb-[env(safe-area-inset-bottom)]" onClick={(e) => e.stopPropagation()}>
                    <BotonPresupuesto href={presupuestoDe(fotoGrande)} onClick={alPedirPresupuesto} precio={precioDe(fotoGrande)} />
                    <BotonSimulador fotoId={fotoGrande.id} enSimulador={enSimulador} onClick={alProbarEnSimulador} />
                  </div>
                )}
              </div>
            )}

            <div className="shrink-0 border-t border-navy-900/10 bg-cream-50 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3">
              <form onSubmit={onSubmit} className="flex items-center gap-2">
                <label htmlFor="chat-input" className="sr-only">
                  Escribe tu pregunta
                </label>
                <input
                  id="chat-input"
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={600}
                  placeholder={dictado.escuchando ? "Te escucho…" : "Escribe tu pregunta…"}
                  autoComplete="off"
                  className="h-12 flex-1 rounded-xl border border-input bg-white px-3.5 text-base text-ink outline-none placeholder:text-ink-soft focus:border-navy-700 focus:ring-2 focus:ring-navy-700/20"
                />
                {dictado.disponible && (
                  <button
                    type="button"
                    onClick={() => {
                      if (dictado.escuchando) dictado.parar();
                      else {
                        registrar("chat", { accion: "dictado" });
                        dictado.empezar();
                      }
                    }}
                    aria-label={dictado.escuchando ? "Dejar de dictar" : "Dictar por voz"}
                    aria-pressed={dictado.escuchando}
                    title={dictado.escuchando ? "Dejar de dictar" : "Dictar por voz"}
                    className={cn(
                      "relative grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl border transition-colors",
                      dictado.escuchando
                        ? "border-red-600 bg-red-600 text-white hover:bg-red-700"
                        : "border-navy-900/15 bg-white text-navy-900 hover:border-navy-900/35 hover:bg-cream-100",
                    )}
                  >
                    {dictado.escuchando && <span aria-hidden className="absolute inset-0 animate-ping rounded-xl bg-red-600/40 motion-reduce:hidden" />}
                    {dictado.escuchando ? <Square className="relative size-4 fill-current" /> : <Mic className="size-5" />}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label="Enviar"
                  className="grid size-12 cursor-pointer place-items-center rounded-xl bg-navy-900 text-cream-100 transition-colors hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowUp className="size-5" />
                </button>
              </form>
              {dictado.error && (
                <p role="status" className="mt-2 text-center text-[12.5px] text-red-700">
                  {dictado.error}
                </p>
              )}
              <p className="mt-2 text-center text-[11.5px] text-ink-soft">
                Respuestas orientativas.{" "}
                <a href={whatsappLink(undefined, web.site.whatsapp)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  Hablar con una persona
                </a>
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "Cerrar asistente virtual" : "Abrir asistente virtual"}
        className={cn(
          "glass-dark pointer-events-auto flex min-h-14 cursor-pointer items-center gap-3 rounded-full p-2 text-left text-cream-100 shadow-[0_16px_40px_-16px_rgb(6_26_46/0.7)] transition-opacity sm:pr-5 land:pr-2",
          open && "pointer-events-none opacity-0",
        )}
        whileHover={{ y: -2 }}
      >
        <span className="relative grid size-10 place-items-center rounded-full bg-cream-200 text-navy-900">
          <Bot aria-hidden className="size-5" />
          <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-navy-900 bg-emerald-400" />
        </span>
        <span className="hidden sm:block land:hidden">
          <span className="block text-sm font-medium leading-tight">Asistente virtual</span>
          <span className="block text-xs text-cream-100/70">¿Dudas sobre cristales?</span>
        </span>
      </motion.button>
    </>
  );
}
