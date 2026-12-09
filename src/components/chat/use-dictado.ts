"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Dictado por voz del asistente: el cliente pulsa el micrófono, habla y lo que dice va apareciendo en la caja de
 * escribir, en español. Lo pasa a texto el propio navegador (Web Speech API): no hay que subir audio a ningún sitio
 * ni cuesta nada. Funciona en Chrome y Edge (ordenador y Android) y en Safari (Mac e iPhone). En los navegadores que
 * no lo tienen (Firefox), el micrófono no se enseña.
 *
 * Al terminar de hablar se para solo; el texto se queda en la caja para que el cliente lo revise y lo envíe.
 */

type ResultadoVoz = { isFinal: boolean; 0: { transcript: string } };
type EventoVoz = { resultIndex: number; results: ArrayLike<ResultadoVoz> };
type ErrorVoz = { error: string };

interface Reconocedor {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: EventoVoz) => void) | null;
  onerror: ((e: ErrorVoz) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type ConstructorReconocedor = new () => Reconocedor;

function constructorReconocedor(): ConstructorReconocedor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: ConstructorReconocedor; webkitSpeechRecognition?: ConstructorReconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Mensaje para el cliente según el error del navegador (null: no hace falta decir nada). */
export function mensajeErrorDictado(codigo: string): string | null {
  switch (codigo) {
    case "aborted":
      return null;
    case "no-speech":
      return "No te he oído. Pulsa el micrófono y habla un poco más cerca.";
    case "not-allowed":
    case "service-not-allowed":
      return "Para dictar, permite el uso del micrófono en tu navegador.";
    case "audio-capture":
      return "No encuentro ningún micrófono en este dispositivo.";
    case "network":
      return "El dictado necesita conexión a internet. Prueba otra vez o escribe tu pregunta.";
    default:
      return "No he podido escucharte. Prueba otra vez o escribe tu pregunta.";
  }
}

/** Une lo que ya había escrito con lo dictado, con un espacio entre medias y sin pasar del máximo. */
export function unirDictado(base: string, dictado: string, max: number): string {
  const limpio = dictado.replace(/\s+/g, " ").trim();
  if (!limpio) return base.slice(0, max);
  const antes = base.trimEnd();
  const texto = antes ? `${antes} ${limpio}` : limpio.charAt(0).toUpperCase() + limpio.slice(1);
  return texto.slice(0, max);
}

const sinCambios = () => () => {};

export function useDictado({
  texto, alCambiar, max,
}: {
  /** Lo que hay escrito en la caja al empezar a dictar (lo dictado se añade detrás). */
  texto: string;
  alCambiar: (texto: string) => void;
  max: number;
}) {
  // Se mira en el navegador; al generar la página en el servidor, no hay micrófono.
  const disponible = useSyncExternalStore(sinCambios, () => constructorReconocedor() !== null, () => false);
  const [escuchando, setEscuchando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reconocedor = useRef<Reconocedor | null>(null);
  const actual = useRef({ texto, alCambiar, max });
  useEffect(() => {
    actual.current = { texto, alCambiar, max };
  });

  useEffect(() => () => reconocedor.current?.abort(), []);

  const parar = useCallback(() => {
    reconocedor.current?.stop();
  }, []);

  const cancelar = useCallback(() => {
    reconocedor.current?.abort();
    reconocedor.current = null;
    setEscuchando(false);
  }, []);

  const empezar = useCallback(() => {
    const Ctor = constructorReconocedor();
    if (!Ctor || reconocedor.current) return;
    setError(null);
    const r = new Ctor();
    r.lang = "es-ES";
    // Una frase cada vez: en Android, el modo continuo repite palabras y no se para nunca.
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 1;
    const base = actual.current.texto;
    r.onresult = (e) => {
      let dicho = "";
      for (let i = 0; i < e.results.length; i++) dicho += e.results[i][0].transcript;
      actual.current.alCambiar(unirDictado(base, dicho, actual.current.max));
    };
    r.onerror = (e) => setError(mensajeErrorDictado(e.error));
    r.onend = () => {
      if (reconocedor.current === r) reconocedor.current = null;
      setEscuchando(false);
    };
    reconocedor.current = r;
    try {
      r.start();
      setEscuchando(true);
    } catch {
      reconocedor.current = null;
      setError(mensajeErrorDictado(""));
    }
  }, []);

  return { disponible, escuchando, error, empezar, parar, cancelar, borrarError: () => setError(null) };
}
