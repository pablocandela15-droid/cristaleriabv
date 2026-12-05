import { cacheLife } from "next/cache";
import { addressLine } from "@/content/site";
import { desplazamiento, nombreCompleto, textoDesplazamiento, zonas } from "@/content/zonas";
import { obtenerWeb } from "@/lib/web/datos";

/**
 * /llms.txt: resumen de la web en texto plano para los asistentes de IA
 * (propuesta llmstxt.org). Sale de los mismos datos que la web (panel o código),
 * así que se actualiza solo cuando cambian el teléfono, los servicios o las FAQ.
 */
export async function GET() {
  return new Response(await texto(), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

async function texto() {
  "use cache";
  cacheLife("hours");
  const { site, services, faqs } = await obtenerWeb();
  const u = site.url;
  const lineas = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} (${site.shortName}) es una cristalería con taller propio en ${addressLine(site)}, en la comarca del Baix Vinalopó. Más de ${site.yearsExperience} años midiendo, fabricando e instalando cristal y aluminio a medida.`,
    "",
    "## Datos de contacto",
    "",
    ...site.phones.map((p) => `- Teléfono${p.label ? ` (${p.label})` : ""}: ${p.display}`),
    `- WhatsApp: +${site.whatsapp}`,
    `- Email: ${site.email}`,
    `- Dirección: ${addressLine(site)}`,
    ...site.hours.map((h) => `- Horario, ${h.days.toLowerCase()}: ${h.time}`),
    `- Zona de trabajo: ${site.serviceArea}`,
    "",
    "## Servicios",
    "",
    ...services.map((s) => `- [${s.seoTitle}](${u}/servicios/${s.slug}): ${s.intro}`),
    "",
    "## Poblaciones",
    "",
    "Visita técnica para tomar medidas: gratis en Crevillente; fuera, 10 € por cada 10 km (o fracción) desde el taller.",
    "",
    ...zonas.map((z) => `- [Cristalería en ${nombreCompleto(z)}](${u}/cristaleria/${z.slug}): ${z.comarca}. Visita técnica ${textoDesplazamiento(desplazamiento(z.name))}.`),
    "",
    "## Herramientas",
    "",
    `- [Calculadora de presupuesto orientativo](${u}/presupuesto)`,
    `- [Simulador de mamparas en tu baño](${u}/simulador)`,
    `- [Trabajos realizados](${u}/trabajos)`,
    `- [Contacto y visita técnica](${u}/contacto)`,
    "",
    "## Preguntas frecuentes",
    "",
    ...faqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
  ];
  return lineas.join("\n");
}
