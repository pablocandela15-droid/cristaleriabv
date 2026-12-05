import { BackendError, callFunction, isBackendConfigured } from "@/lib/backend";
import { registrarContactoEnviado } from "@/lib/actividad";

/**
 * Reservas de visitas técnicas con hora (edge function `visitas-web` del panel). El panel decide las franjas,
 * los tipos de visita y si están encendidas; apagadas (o sin backend) la web sigue pidiendo la visita por WhatsApp.
 */
const FUNCION = "visitas-web";

export type TipoVisita = { clave: string; nombre: string; minutos: number };
export type ConfigVisitas = { activo: boolean; tipos: TipoVisita[]; antelacion: { min: number; max: number } };
export type DiaLibre = { fecha: string; horas: string[] };
export type Reserva = { referencia: string; fecha: string; hora: string; tipo: string; minutos: number };
export type Propuesta = {
  estado: "pendiente" | "aceptada" | "rechazada" | "caducada" | "anulada";
  aplicada: boolean;
  sin_aplicar: boolean;
  fecha: string;
  hora: string;
  hora_actual: string;
  hora_propuesta: string;
  tipo: string;
  poblacion: string;
  nombre: string;
  caduca_en: string;
  cancelada: boolean;
};

/** Código del enlace que recibe el cliente: `<uuid>.<24 hex>`. */
export const CODIGO_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[0-9a-f]{24}$/i;

export const visitasDisponibles = isBackendConfigured;

/** Error con el mensaje para el cliente; `apagado` si las reservas online están apagadas. */
export class ErrorVisitas extends Error {
  constructor(message: string, public estado?: number) {
    super(message);
  }
  get apagado() {
    return this.estado === 503;
  }
  get ocupada() {
    return this.estado === 409;
  }
}

async function llamar<T>(cuerpo: Record<string, unknown>): Promise<T> {
  try {
    return await callFunction<T>(FUNCION, cuerpo, AbortSignal.timeout(20_000));
  } catch (e) {
    if (e instanceof BackendError) throw new ErrorVisitas(e.message, e.status);
    throw new ErrorVisitas("No hemos podido conectar. Revisa tu conexión o escríbenos por WhatsApp.");
  }
}

/** Configuración pública. Sin backend o si falla, `null` (la web usa el formulario de siempre). */
export async function leerConfigVisitas(): Promise<ConfigVisitas | null> {
  if (!visitasDisponibles) return null;
  try {
    return await llamar<ConfigVisitas>({ accion: "config" });
  } catch {
    return null;
  }
}

export const buscarHuecos = (direccion: string, poblacion: string, tipo: string) =>
  llamar<{ dias: DiaLibre[]; direccion_mapa: string | null }>({ accion: "huecos", direccion, poblacion, tipo });

/** «Usar mi ubicación»: de las coordenadas del móvil a calle y población (el cliente las puede corregir). */
export const direccionDeUbicacion = (lat: number, lng: number) =>
  llamar<{ direccion: string; poblacion: string }>({ accion: "ubicacion", lat, lng });

/** ¿La población del calculador de desplazamiento es un nombre de verdad? («Mi ubicación (≈12 km)» no lo es.) */
export const esPoblacionReal = (lugar?: string | null): lugar is string =>
  Boolean(lugar) && !/^(mi ubicación|otra ubicación)/i.test(lugar!.trim());

export async function reservarVisita(datos: {
  fecha: string; hora: string; tipo: string; nombre: string; telefono: string; email?: string; direccion: string; poblacion: string;
  notas?: string; consent: boolean; website?: string;
}): Promise<Reserva> {
  const r = await llamar<Reserva>({ accion: "reservar", ...datos });
  registrarContactoEnviado("visita", "servidor");
  return r;
}

export const leerPropuesta = (codigo: string) => llamar<Propuesta>({ accion: "propuesta", codigo });
export const responderPropuesta = (codigo: string, acepta: boolean) => llamar<Propuesta>({ accion: "responder", codigo, acepta });

/** «martes, 8 de diciembre» (la fecha va sin hora: se lee en UTC para no cambiar de día). */
export function fechaLarga(fecha: string): string {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}
