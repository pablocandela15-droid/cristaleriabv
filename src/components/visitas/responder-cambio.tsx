"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { AvisoEstado, BOTON_PRINCIPAL } from "@/components/newsletter/aviso-estado";
import { useWeb } from "@/components/site/web-provider";
import { whatsappLink } from "@/content/site";
import { CODIGO_RE, ErrorVisitas, fechaLarga, leerPropuesta, responderPropuesta, visitasDisponibles, type Propuesta } from "@/lib/visitas";

const sinSuscripcion = () => () => {};
function codigoDeLaUrl(): string {
  const tramo = window.location.pathname.split("/").filter(Boolean)[1] ?? new URLSearchParams(window.location.search).get("c") ?? "";
  try {
    return decodeURIComponent(tramo).trim();
  } catch {
    return "";
  }
}

type Estado =
  | { tipo: "cargando" }
  | { tipo: "error"; mensaje: string }
  | { tipo: "listo"; p: Propuesta; enviando: boolean | "si" | "no" };

/**
 * /visita/<código>: para hacer la ruta del día más corta proponemos otra hora; el cliente la acepta o mantiene la
 * suya. No responde al abrirse (WhatsApp y los antivirus abren los enlaces solos): hay que pulsar un botón.
 */
export function ResponderCambioVisita() {
  const { site } = useWeb();
  // El código va en la dirección (/visita/<código>, o /visita?c=<código>): solo se lee en el navegador.
  const codigo = useSyncExternalStore(sinSuscripcion, codigoDeLaUrl, () => null);
  const valido = codigo !== null && CODIGO_RE.test(codigo);
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });

  useEffect(() => {
    if (!codigo || !valido || !visitasDisponibles) return;
    let vivo = true;
    leerPropuesta(codigo)
      .then((p) => vivo && setEstado({ tipo: "listo", p, enviando: false }))
      .catch((e) => vivo && setEstado({ tipo: "error", mensaje: e instanceof ErrorVisitas ? e.message : "No hemos podido cargar la propuesta." }));
    return () => {
      vivo = false;
    };
  }, [codigo, valido]);

  const whatsapp = whatsappLink("Hola, os escribo por el cambio de hora de mi visita técnica.", site.whatsapp);
  const contacto = (
    <p>
      ¿Alguna duda?{" "}
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="font-medium text-navy-900 underline underline-offset-4">
        Escríbenos por WhatsApp
      </a>
      {site.phones[0] ? <> o llámanos al {site.phones[0].display}</> : null}.
    </p>
  );

  if (!visitasDisponibles) {
    return <AvisoEstado tono="info" titulo="Ahora mismo no podemos cargar tu visita">{contacto}</AvisoEstado>;
  }
  if (codigo === null) return <AvisoEstado tono="cargando" titulo="Comprobando el enlace…" />;
  if (!valido) {
    return (
      <AvisoEstado tono="error" titulo="El enlace no es válido">
        <p>Comprueba que lo has abierto entero desde el mensaje de WhatsApp.</p>
        {contacto}
      </AvisoEstado>
    );
  }
  if (estado.tipo === "cargando") return <AvisoEstado tono="cargando" titulo="Comprobando el enlace…" />;
  if (estado.tipo === "error") return <AvisoEstado tono="error" titulo="No hemos podido abrir la propuesta"><p>{estado.mensaje}</p>{contacto}</AvisoEstado>;

  const { p, enviando } = estado;
  const dia = fechaLarga(p.fecha);
  async function responder(acepta: boolean) {
    setEstado({ tipo: "listo", p, enviando: acepta ? "si" : "no" });
    try {
      const r = await responderPropuesta(codigo!, acepta);
      setEstado({ tipo: "listo", p: r, enviando: false });
    } catch (e) {
      setEstado({ tipo: "error", mensaje: e instanceof ErrorVisitas ? e.message : "No se ha podido guardar tu respuesta." });
    }
  }

  if (p.cancelada) {
    return <AvisoEstado tono="info" titulo="Esta visita está cancelada">{contacto}</AvisoEstado>;
  }
  if (p.estado === "aceptada") {
    return (
      <AvisoEstado tono="ok" titulo="¡Gracias! Has aceptado la nueva hora">
        {p.aplicada ? (
          <p>Te esperamos el <strong className="text-navy-900">{dia}</strong> a las <strong className="text-navy-900">{p.hora}</strong>.</p>
        ) : p.sin_aplicar ? (
          <p>Al final no ha hecho falta cambiarla: mantenemos tu visita el <strong className="text-navy-900">{dia}</strong> a las <strong className="text-navy-900">{p.hora}</strong>.</p>
        ) : (
          <p>
            Estamos cuadrando la ruta con el resto de visitas del día. Si todo encaja, pasaremos a las <strong className="text-navy-900">{p.hora_propuesta}</strong>; si
            no, mantenemos tu hora ({p.hora_actual}) y te avisamos.
          </p>
        )}
        {contacto}
      </AvisoEstado>
    );
  }
  if (p.estado === "rechazada" || p.estado === "caducada" || p.estado === "anulada") {
    return (
      <AvisoEstado tono="info" titulo={p.estado === "rechazada" ? "Perfecto, mantenemos tu hora" : "Mantenemos tu hora"}>
        <p>Te esperamos el <strong className="text-navy-900">{dia}</strong> a las <strong className="text-navy-900">{p.hora}</strong>.</p>
        {p.estado === "caducada" && <p>El plazo para responder a la propuesta ya ha pasado.</p>}
        {contacto}
      </AvisoEstado>
    );
  }

  const caduca = new Date(p.caduca_en).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <div className="max-w-2xl space-y-6 rounded-2xl border border-navy-900/10 bg-cream-50 p-5 sm:p-7">
      <div className="space-y-2">
        <h2 className="text-2xl font-medium">Hola, {p.nombre}</h2>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          Para organizar mejor la ruta del <strong className="text-navy-900">{dia}</strong> y llegar puntuales a todas las visitas, ¿te viene bien que
          pasemos por {p.poblacion} a otra hora?
        </p>
      </div>
      <div className="flex items-center justify-center gap-4 rounded-xl bg-white px-4 py-5 text-center">
        <div>
          <p className="text-xs uppercase tracking-wide text-ink-soft">Tu hora</p>
          <p className="font-mono text-2xl text-ink-soft line-through decoration-1">{p.hora_actual}</p>
        </div>
        <ArrowRight aria-hidden className="size-6 text-gold-600" />
        <div>
          <p className="text-xs uppercase tracking-wide text-ink-soft">Nueva hora</p>
          <p className="font-mono text-3xl font-medium text-navy-900">{p.hora_propuesta}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" className={BOTON_PRINCIPAL} disabled={enviando !== false} onClick={() => responder(true)}>
          {enviando === "si" && <LoaderCircle aria-hidden className="size-5 animate-spin" />} Acepto las {p.hora_propuesta}
        </button>
        <button
          type="button"
          disabled={enviando !== false}
          onClick={() => responder(false)}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-navy-900 px-5 font-medium text-navy-900 transition-colors hover:bg-navy-900 hover:text-cream-100 disabled:opacity-60"
        >
          {enviando === "no" && <LoaderCircle aria-hidden className="size-5 animate-spin" />} Prefiero mis {p.hora_actual}
        </button>
      </div>
      <p className="text-sm text-ink-soft">
        Si no respondes antes del {caduca}, mantenemos tu hora. Nada cambia sin tu confirmación.{" "}
        <Link href="/" className="underline underline-offset-4">Volver a la web</Link>
      </p>
    </div>
  );
}
