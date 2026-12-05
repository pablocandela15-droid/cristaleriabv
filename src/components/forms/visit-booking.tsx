"use client";

import { useState, type FormEvent } from "react";
import { CalendarCheck, CheckCircle2, LoaderCircle, LocateFixed, Search } from "lucide-react";
import { toast } from "sonner";
import { ChoiceChips, Field, TextArea, TextInput } from "@/components/forms/fields";
import { ConsentCheckbox, Honeypot } from "@/components/forms/consent";
import { validators, type AppointmentRequest } from "@/lib/requests";
import { useFormularioActividad } from "@/lib/actividad/react";
import { useWeb } from "@/components/site/web-provider";
import type { TravelResult } from "@/components/tools/travel-cost";
import {
  buscarHuecos, direccionDeUbicacion, ErrorVisitas, esPoblacionReal, fechaLarga, reservarVisita, type ConfigVisitas, type DiaLibre, type Reserva,
} from "@/lib/visitas";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"name" | "phone" | "email" | "address" | "town" | "hour" | "consent", string>>;

/**
 * Reserva de la visita técnica con día y hora: el cliente pone la dirección, ve las horas libres (calculadas con las
 * franjas del jefe, la duración de la visita y el tiempo de coche entre visitas) y reserva. Si las reservas se apagan
 * a mitad (503), `onApagado` vuelve al formulario de siempre (WhatsApp).
 */
export function VisitBooking({
  config,
  service,
  travel,
  quote,
  onDone,
  onApagado,
}: {
  config: ConfigVisitas;
  service?: string;
  travel?: TravelResult | null;
  quote?: AppointmentRequest["quote"];
  onDone?: () => void;
  onApagado: () => void;
}) {
  const { site } = useWeb();
  const [form, setForm] = useState({
    tipo: config.tipos[0]?.clave ?? "",
    address: "",
    town: esPoblacionReal(travel?.place) ? travel.place : "",
    name: "",
    phone: "",
    email: "",
    notes: "",
    consent: false,
    website: "",
  });
  const [dias, setDias] = useState<DiaLibre[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [hueco, setHueco] = useState<{ fecha: string; hora: string } | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending">("idle");
  const [hecha, setHecha] = useState<Reserva | null>(null);
  const [verTodos, setVerTodos] = useState(false);
  const { conectar, onFocusCapture, errorValidacion, envio } = useFormularioActividad("visita");
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  // Si cambia algo que mueve los huecos, hay que volver a buscarlos.
  const cambiaLugar = <K extends "tipo" | "address" | "town">(k: K, v: string) => {
    set(k, v);
    setDias(null);
    setHueco(null);
  };
  // Si cambia la población del calculador de desplazamiento, se copia (patrón «ajustar el estado al renderizar»).
  const [lugarPrevio, setLugarPrevio] = useState(travel?.place);
  if (travel?.place !== lugarPrevio) {
    setLugarPrevio(travel?.place);
    if (esPoblacionReal(travel?.place)) cambiaLugar("town", travel.place);
  }

  // «Usar mi ubicación»: rellena calle y población con la ubicación del móvil; se pueden corregir.
  const [ubicando, setUbicando] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  function usarUbicacion() {
    if (!("geolocation" in navigator)) {
      setAvisoUbicacion({ tipo: "error", texto: "Tu navegador no permite usar la ubicación. Escribe la dirección." });
      return;
    }
    setUbicando(true);
    setAvisoUbicacion(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const d = await direccionDeUbicacion(pos.coords.latitude, pos.coords.longitude);
          cambiaLugar("address", d.direccion);
          cambiaLugar("town", d.poblacion);
          setErrors((x) => ({ ...x, address: undefined, town: undefined }));
          setAvisoUbicacion({ tipo: "ok", texto: "Revisa que la calle y el número sean los de la visita y corrígelos si hace falta." });
        } catch (e) {
          if (e instanceof ErrorVisitas && e.apagado) return onApagado();
          setAvisoUbicacion({ tipo: "error", texto: e instanceof Error ? e.message : "No hemos podido usar tu ubicación. Escribe la dirección." });
        } finally {
          setUbicando(false);
        }
      },
      (err) => {
        setUbicando(false);
        setAvisoUbicacion({
          tipo: "error",
          texto: err.code === err.PERMISSION_DENIED
            ? "No has dado permiso para usar tu ubicación. Escribe la dirección o actívalo en los ajustes del navegador."
            : "No hemos podido obtener tu ubicación. Escribe la dirección.",
        });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  function fallo(e: unknown) {
    if (e instanceof ErrorVisitas && e.apagado) {
      onApagado();
      return;
    }
    const phone = site.phones[0]?.display;
    toast.error(e instanceof Error ? e.message : "No se ha podido completar", {
      description: phone ? `Si lo prefieres, llámanos al ${phone}.` : "Si lo prefieres, escríbenos por WhatsApp.",
    });
  }

  async function verHoras() {
    const e: Errors = {};
    if (form.address.trim().length < 3) e.address = "Escribe la calle y el número";
    if (form.town.trim().length < 2) e.town = "Escribe la población";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBuscando(true);
    try {
      const r = await buscarHuecos(form.address.trim(), form.town.trim(), form.tipo);
      setDias(r.dias);
      setHueco(null);
      setVerTodos(false);
    } catch (er) {
      fallo(er);
    } finally {
      setBuscando(false);
    }
  }

  function validate(): Errors {
    const e: Errors = {
      name: validators.name(form.name),
      phone: validators.phone(form.phone),
      email: validators.email(form.email),
      consent: validators.consent(form.consent),
      hour: hueco ? undefined : "Elige el día y la hora de la visita",
    };
    return Object.fromEntries(Object.entries(e).filter(([, v]) => v)) as Errors;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length || !hueco) {
      errorValidacion(Object.keys(e).length);
      return;
    }
    envio();
    setState("sending");
    const extra = [
      service && `Servicio: ${service}`,
      travel && `Desplazamiento: ${travel.free ? "gratuito" : `${travel.cost} €`} (${travel.km} km)`,
      quote && `Presupuesto orientativo: ${quote.total} € (${quote.category})`,
      form.notes.trim(),
    ].filter(Boolean).join("\n");
    try {
      const r = await reservarVisita({
        fecha: hueco.fecha,
        hora: hueco.hora,
        tipo: form.tipo,
        nombre: form.name.trim(),
        telefono: form.phone.trim(),
        email: form.email.trim() || undefined,
        direccion: form.address.trim(),
        poblacion: form.town.trim(),
        notas: extra || undefined,
        consent: form.consent,
        website: form.website,
      });
      setHecha(r);
    } catch (er) {
      setState("idle");
      if (er instanceof ErrorVisitas && er.ocupada) {
        toast.error("Esa hora se acaba de ocupar", { description: "Te enseñamos las horas libres de nuevo." });
        void verHoras();
        return;
      }
      fallo(er);
    }
  }

  if (hecha) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
        <CheckCircle2 aria-hidden className="size-12 text-whatsapp" />
        <h3 className="text-2xl font-medium">¡Visita reservada!</h3>
        <p className="max-w-sm text-ink-soft">
          Gracias, {form.name.trim().split(" ")[0]}. Te esperamos el <strong className="font-medium text-navy-900">{fechaLarga(hecha.fecha)}</strong> a
          las <strong className="font-medium text-navy-900">{hecha.hora}</strong> en {form.town.trim()}.
        </p>
        <p className="max-w-sm text-sm text-ink-soft">
          Referencia {hecha.referencia}. Si para hacer la ruta del día nos viniera mejor otra hora, te lo preguntaremos por WhatsApp: solo
          la cambiamos si aceptas.
        </p>
        {onDone && (
          <button onClick={onDone} className="mt-2 min-h-11 cursor-pointer rounded-lg px-4 font-medium text-navy-900 underline underline-offset-4">
            Cerrar
          </button>
        )}
      </div>
    );
  }

  const tipoSel = config.tipos.find((t) => t.clave === form.tipo);
  const visibles = dias ? (verTodos ? dias : dias.slice(0, 6)) : [];

  return (
    <form ref={conectar} onFocusCapture={onFocusCapture} onSubmit={onSubmit} noValidate className="relative space-y-5">
      <Honeypot value={form.website} onChange={(v) => set("website", v)} />

      {config.tipos.length > 1 && (
        <Field label="¿Qué necesitas?" hint="La duración es orientativa.">
          {(p) => (
            <ChoiceChips
              id={p.id}
              name="tipo"
              value={form.tipo}
              onChange={(v) => cambiaLugar("tipo", v)}
              options={config.tipos.map((t) => ({ value: t.clave, label: t.nombre, hint: `${t.minutos} min` }))}
            />
          )}
        </Field>
      )}

      <div className="space-y-2">
        <button
          type="button"
          onClick={usarUbicacion}
          disabled={ubicando}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-navy-900/15 bg-cream-50 px-4 text-sm font-medium text-navy-900 transition-colors hover:border-navy-900/35 disabled:opacity-60 sm:w-auto"
        >
          {ubicando ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <LocateFixed aria-hidden className="size-4" />}
          {ubicando ? "Buscando tu dirección…" : "Usar mi ubicación"}
        </button>
        {avisoUbicacion && (
          <p role={avisoUbicacion.tipo === "error" ? "alert" : "status"} className={cn("text-[13px] leading-snug", avisoUbicacion.tipo === "error" ? "text-destructive" : "text-ink-soft")}>
            {avisoUbicacion.texto}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Dirección de la visita" required error={errors.address}>
          {(p) => <TextInput {...p} autoComplete="street-address" placeholder="Calle y número" value={form.address} onChange={(e) => cambiaLugar("address", e.target.value)} />}
        </Field>
        <Field label="Población" required error={errors.town}>
          {(p) => <TextInput {...p} autoComplete="address-level2" value={form.town} onChange={(e) => cambiaLugar("town", e.target.value)} />}
        </Field>
      </div>

      {!dias && (
        <button
          type="button"
          onClick={verHoras}
          disabled={buscando}
          className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-navy-900 px-5 font-medium text-navy-900 transition-colors hover:bg-navy-900 hover:text-cream-100 disabled:opacity-60"
        >
          {buscando ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <Search aria-hidden className="size-5" />}
          Ver días y horas libres
        </button>
      )}

      {dias && (
        <fieldset className="space-y-3" aria-describedby={errors.hour ? "error-hora" : undefined}>
          <legend className="text-sm font-medium text-navy-900">
            Elige día y hora{tipoSel ? ` (la visita dura unos ${tipoSel.minutos} min)` : ""}
          </legend>
          {dias.length === 0 ? (
            <p className="rounded-xl bg-cream-200/50 px-4 py-3 text-sm text-navy-900">
              No quedan horas libres en las próximas semanas para esa zona. Escríbenos por WhatsApp o llámanos y lo buscamos juntos.
            </p>
          ) : (
            <div className="space-y-3">
              {visibles.map((d) => (
                <div key={d.fecha}>
                  <p className="mb-1.5 text-sm first-letter:uppercase text-ink-soft">{fechaLarga(d.fecha)}</p>
                  <div role="radiogroup" aria-label={fechaLarga(d.fecha)} className="flex flex-wrap gap-2">
                    {d.horas.map((h) => {
                      const sel = hueco?.fecha === d.fecha && hueco.hora === h;
                      return (
                        <button
                          key={h}
                          type="button"
                          role="radio"
                          aria-checked={sel}
                          onClick={() => { setHueco({ fecha: d.fecha, hora: h }); setErrors((x) => ({ ...x, hour: undefined })); }}
                          className={cn(
                            "min-h-11 min-w-[4.5rem] cursor-pointer rounded-xl border px-3 font-mono text-sm transition-all",
                            sel ? "border-navy-900 bg-navy-900 text-cream-100 shadow-layered" : "border-input bg-white text-ink hover:border-navy-900/35",
                          )}
                        >
                          {h}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {dias.length > 6 && !verTodos && (
                <button type="button" onClick={() => setVerTodos(true)} className="cursor-pointer text-sm font-medium text-navy-900 underline underline-offset-4">
                  Ver más días ({dias.length - 6})
                </button>
              )}
            </div>
          )}
          {errors.hour && <p id="error-hora" className="text-sm text-destructive">{errors.hour}</p>}
        </fieldset>
      )}

      {dias && dias.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre" required error={errors.name}>
              {(p) => <TextInput {...p} autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />}
            </Field>
            <Field label="Teléfono (WhatsApp)" required error={errors.phone}>
              {(p) => <TextInput {...p} type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />}
            </Field>
            <Field label="Email" error={errors.email} hint="Opcional, para enviarte el presupuesto detallado." className="sm:col-span-2">
              {(p) => <TextInput {...p} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />}
            </Field>
          </div>
          <Field label="Comentarios">
            {(p) => (
              <TextArea {...p} maxLength={500} placeholder="Piso, cómo llegar o cualquier detalle de la obra" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
            )}
          </Field>
          {travel && (
            <p className="rounded-xl bg-cream-200/50 px-4 py-3 text-sm text-navy-900">
              Visita técnica en <strong className="font-medium">{travel.place}</strong>: {travel.free ? "gratuita" : `${travel.cost} € de desplazamiento`}.
            </p>
          )}
          <ConsentCheckbox checked={form.consent} onChange={(v) => set("consent", v)} error={errors.consent} />
          <button
            type="submit"
            disabled={state === "sending"}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 font-medium text-cream-100 shadow-layered transition-colors hover:bg-navy-800 disabled:opacity-60"
          >
            {state === "sending" ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : <CalendarCheck aria-hidden className="size-5" />}
            {hueco ? `Reservar el ${fechaLarga(hueco.fecha)} a las ${hueco.hora}` : "Reservar visita técnica"}
          </button>
        </>
      )}
    </form>
  );
}
