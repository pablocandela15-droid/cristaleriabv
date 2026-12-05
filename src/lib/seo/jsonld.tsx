/**
 * Datos estructurados (schema.org en JSON-LD) para Google y para los asistentes
 * de IA (ChatGPT, Gemini, Perplexity…), que los usan para entender quién es el
 * negocio, qué hace y dónde. Todo sale de los datos de la web (panel o código):
 * aquí no se inventa nada (ni reseñas, ni precios, ni redes).
 */
import type { Faq } from "@/content/faq";
import type { Service } from "@/content/services";
import type { Site } from "@/content/site";
import { mapsLink } from "@/content/site";
import { zonas } from "@/content/zonas";

/** Identificador estable del negocio, para enlazar unas entidades con otras. */
export const negocioId = (site: Site) => `${site.url}/#negocio`;
export const webId = (site: Site) => `${site.url}/#web`;

const DIAS: Record<string, string[]> = {
  laborables: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
};

/** Convierte «9:00 – 13:30 y 16:00 – 19:30» en tramos { opens, closes }. */
function tramos(time: string) {
  return [...time.matchAll(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/g)].map((m) => ({
    opens: `${m[1].padStart(2, "0")}:${m[2]}`,
    closes: `${m[3].padStart(2, "0")}:${m[4]}`,
  }));
}

/** Horario de lunes a viernes (el primer tramo de `site.hours`, que es el que se edita en el panel). */
function horario(site: Site) {
  const laborable = site.hours.find((h) => /lunes/i.test(h.days) && /viernes/i.test(h.days));
  const t = laborable ? tramos(laborable.time) : [];
  return t.map((x) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DIAS.laborables, ...x }));
}

export function negocioJsonLd(site: Site, services: Service[]) {
  const horas = horario(site);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": webId(site),
        url: site.url,
        name: site.name,
        alternateName: site.shortName,
        inLanguage: "es-ES",
        publisher: { "@id": negocioId(site) },
      },
      {
        "@type": "HomeAndConstructionBusiness",
        "@id": negocioId(site),
        name: site.name,
        alternateName: [site.shortName, "Cristalería BV"].filter((v, i, a) => a.indexOf(v) === i),
        description: site.description,
        slogan: site.tagline,
        url: site.url,
        logo: `${site.url}/brand/icon-512.png`,
        image: `${site.url}/brand/icon-512.png`,
        telephone: site.phones[0]?.tel,
        email: site.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: site.address.street,
          postalCode: site.address.postalCode,
          addressLocality: site.address.city,
          addressRegion: site.address.province,
          addressCountry: "ES",
        },
        geo: { "@type": "GeoCoordinates", latitude: site.address.lat, longitude: site.address.lon },
        ...(horas.length ? { openingHoursSpecification: horas } : {}),
        hasMap: mapsLink(site),
        areaServed: [
          { "@type": "AdministrativeArea", name: "Baix Vinalopó" },
          { "@type": "AdministrativeArea", name: "Provincia de Alicante" },
          ...zonas.map((z) => ({ "@type": "City", name: z.name })),
        ],
        knowsAbout: [
          "Cristalería",
          "Mamparas de baño a medida",
          "Espejos a medida",
          "Cerramientos de terrazas",
          "Carpintería de aluminio",
          "Barandillas de vidrio",
          "Cristal templado",
          "Doble acristalamiento",
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Servicios de cristalería y aluminio",
          itemListElement: services.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.seoTitle, description: s.short, url: `${site.url}/servicios/${s.slug}` },
          })),
        },
        contactPoint: site.phones.map((p) => ({
          "@type": "ContactPoint",
          telephone: p.tel,
          contactType: "customer service",
          areaServed: "ES",
        })),
      },
    ],
  };
}

export function serviceJsonLd(site: Site, s: Service) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${site.url}/servicios/${s.slug}#servicio`,
    name: s.seoTitle,
    serviceType: s.name,
    description: s.intro,
    url: `${site.url}/servicios/${s.slug}`,
    provider: { "@id": negocioId(site) },
    areaServed: [{ "@type": "AdministrativeArea", name: "Baix Vinalopó" }, ...zonas.map((z) => ({ "@type": "City", name: z.name }))],
  };
}

export function faqJsonLd(items: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbJsonLd(site: Site, crumbs: { href: string; label: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ href: "", label: "Inicio" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: `${site.url}${c.href}`,
    })),
  };
}

/** Inserta uno o varios bloques JSON-LD. */
export function JsonLd({ data }: { data: object | object[] }) {
  const list = Array.isArray(data) ? data : [data];
  return (
    <>
      {list.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }} />
      ))}
    </>
  );
}
