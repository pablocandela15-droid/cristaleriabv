import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Calculator, Car, Clock, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { CtaLink } from "@/components/site/cta";
import { ServiceIcon } from "@/components/site/service-icon";
import { FaqSection } from "@/components/home/faq-section";
import type { Faq } from "@/content/faq";
import { addressLine, mapsLink, type Site } from "@/content/site";
import { desplazamiento, nombreCompleto, textoDesplazamiento, zonaBySlug, zonas, type Zona } from "@/content/zonas";
import { TRAVEL_BLOCK_KM, TRAVEL_RATE_EUR } from "@/lib/travel";
import { breadcrumbJsonLd, faqJsonLd, JsonLd, negocioId } from "@/lib/seo/jsonld";
import { obtenerWeb } from "@/lib/web/datos";

export function generateStaticParams() {
  return zonas.map((z) => ({ zona: z.slug }));
}

export async function generateMetadata(props: PageProps<"/cristaleria/[zona]">): Promise<Metadata> {
  const { zona: slug } = await props.params;
  const zona = zonaBySlug(slug);
  if (!zona) return {};
  const { site } = await obtenerWeb();
  const local = zona.name === site.address.city;
  return {
    title: `Cristalería en ${nombreCompleto(zona)}: mamparas, espejos y aluminio`,
    description: local
      ? `Cristalería en ${zona.name} (${site.address.province}) con taller propio en ${site.address.street}. Mamparas, espejos, cerramientos, aluminio y cristal a medida. Visita técnica gratis en ${zona.name}.`
      : `Cristaleros en ${zona.name}: mamparas de baño, espejos, cerramientos, aluminio y cristal a medida. Taller en ${site.address.city}, a ${Math.round(desplazamiento(zona.name)?.km ?? 0)} km. Pide presupuesto.`,
    alternates: { canonical: `/cristaleria/${zona.slug}` },
  };
}

/** Igual que en /servicios/[slug]: el contenido depende del parámetro y va dentro de <Suspense>. */
export default function ZonaPage(props: PageProps<"/cristaleria/[zona]">) {
  return (
    <Suspense fallback={<div className="container-site min-h-[60vh] animate-pulse pt-14" aria-hidden />}>
      <ZonaContent params={props.params} />
    </Suspense>
  );
}

/** Preguntas propias de cada población, con los datos reales del negocio y del desplazamiento. */
function preguntasZona(site: Site, zona: Zona): Faq[] {
  const d = desplazamiento(zona.name);
  const local = zona.name === site.address.city;
  const laborables = site.hours[0];
  const pedanias = (zona.incluye ?? []).map((n) => n.replace(/\s*\(.*\)$/, ""));
  return [
    {
      q: `¿Trabajáis en ${zona.name}?`,
      a: local
        ? `Sí. Nuestro taller está en ${addressLine(site)}, así que ${zona.name} es nuestra casa${pedanias.length ? `, incluidas ${pedanias.join(" y ")}` : ""}. Medimos, fabricamos e instalamos con nuestro propio equipo.`
        : `Sí. Vamos a ${zona.name}${pedanias.length ? ` (también a ${pedanias.join(", ")})` : ""} desde nuestro taller de ${site.address.city}, a unos ${Math.round(d?.km ?? 0)} km por carretera. Medimos, fabricamos e instalamos con nuestro propio equipo.`,
      tags: [],
    },
    {
      q: `¿Cuánto cuesta la visita técnica en ${zona.name}?`,
      a: d?.gratis
        ? `En ${zona.name} la visita técnica para tomar medidas es gratis.`
        : `La visita técnica es gratis dentro de ${site.address.city}. Fuera, cobramos ${TRAVEL_RATE_EUR} € por cada ${TRAVEL_BLOCK_KM} km (o fracción) desde el taller: a ${zona.name} son ${textoDesplazamiento(d)}.`,
      tags: [],
    },
    {
      q: `¿Cómo pido presupuesto en ${zona.name}?`,
      a: `Puedes calcular un presupuesto orientativo en la web en un par de minutos, escribirnos por WhatsApp o llamarnos al ${site.phones[0]?.display ?? ""}. Si hace falta, vamos a medir y te damos el precio cerrado.`,
      tags: [],
    },
    ...(laborables
      ? [{ q: "¿Qué horario tenéis?", a: `${laborables.days}, de ${laborables.time}.${site.hours[1] ? ` ${site.hours[1].days}: ${site.hours[1].time.toLowerCase()}.` : ""}`, tags: [] }]
      : []),
  ];
}

async function ZonaContent({ params }: { params: PageProps<"/cristaleria/[zona]">["params"] }) {
  const { zona: slug } = await params;
  const zona = zonaBySlug(slug);
  if (!zona) notFound();
  const { site, services, faqs, secciones } = await obtenerWeb();
  const d = desplazamiento(zona.name);
  const local = zona.name === site.address.city;
  const phone = site.phones[0];
  const otras = zonas.filter((z) => z.slug !== zona.slug);
  const preguntas = [...preguntasZona(site, zona), ...faqs.slice(0, 4)];
  const crumbs = [
    { href: "/cristaleria", label: "Zonas" },
    { href: `/cristaleria/${zona.slug}`, label: zona.name },
  ];

  const servicioZona = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `Cristalería en ${zona.name}`,
    serviceType: "Cristalería",
    url: `${site.url}/cristaleria/${zona.slug}`,
    provider: { "@id": negocioId(site) },
    areaServed: { "@type": "City", name: zona.name, ...(zona.valenciano ? { alternateName: zona.valenciano } : {}) },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `Servicios de cristalería en ${zona.name}`,
      itemListElement: services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: `${s.seoTitle} en ${zona.name}` } })),
    },
  };

  return (
    <>
      <JsonLd data={[servicioZona, breadcrumbJsonLd(site, crumbs), faqJsonLd(preguntas)]} />
      <PageHeader
        eyebrow={`${zona.comarca} · ${site.address.province}`}
        title={["Cristalería en", { em: zona.name }]}
        intro={
          local
            ? `Somos ${site.name}, la cristalería de ${zona.name}${zona.valenciano ? ` (${zona.valenciano})` : ""}. Más de ${site.yearsExperience} años haciendo mamparas, espejos, cerramientos, aluminio y cristal a medida desde nuestro taller de ${site.address.street}.`
            : `${site.name} trabaja en ${zona.name}${zona.valenciano ? ` (${zona.valenciano})` : ""} desde su taller de ${site.address.city}, a unos ${Math.round(d?.km ?? 0)} km. Más de ${site.yearsExperience} años haciendo mamparas, espejos, cerramientos, aluminio y cristal a medida.`
        }
        crumbs={crumbs}
      >
        <div className="mt-8 flex flex-wrap gap-3">
          {secciones.presupuestos && (
            <CtaLink href="/presupuesto" icon={<Calculator />}>
              Calcular presupuesto
            </CtaLink>
          )}
          {phone && (
            <CtaLink href={`tel:${phone.tel}`} variant="outline" icon={<Phone />}>
              Llamar al {phone.display}
            </CtaLink>
          )}
        </div>
      </PageHeader>

      <section className="pb-16 sm:pb-20">
        <div className="container-site">
          <h2 className="text-3xl font-medium">Qué hacemos en {zona.name}</h2>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s) => (
              <Link
                key={s.slug}
                href={`/servicios/${s.slug}`}
                className="group flex min-w-0 items-center gap-3 rounded-2xl border border-navy-900/10 bg-cream-50 p-4 transition-colors hover:border-navy-900/30"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-900 text-cream-200">
                  <ServiceIcon slug={s.slug} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-navy-900">{s.name}</span>
                  <span className="block text-sm text-ink-soft">{s.short}</span>
                </span>
                <ArrowRight aria-hidden className="size-4 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1" />
              </Link>
            ))}
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-navy-900/10 bg-cream-50 p-6">
              <Car aria-hidden className="size-6 text-navy-900" />
              <h3 className="mt-3 text-lg font-medium">Visita técnica</h3>
              <p className="mt-2 text-[15px] text-ink-soft">
                {d?.gratis
                  ? `Gratis en ${zona.name}.`
                  : `A ${zona.name}: ${textoDesplazamiento(d)}. Gratis dentro de ${site.address.city}; fuera, ${TRAVEL_RATE_EUR} € por cada ${TRAVEL_BLOCK_KM} km.`}
              </p>
            </div>
            <div className="rounded-2xl border border-navy-900/10 bg-cream-50 p-6">
              <MapPin aria-hidden className="size-6 text-navy-900" />
              <h3 className="mt-3 text-lg font-medium">Taller en {site.address.city}</h3>
              <p className="mt-2 text-[15px] text-ink-soft">
                <a href={mapsLink(site)} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
                  {addressLine(site)}
                </a>
              </p>
            </div>
            <div className="rounded-2xl border border-navy-900/10 bg-cream-50 p-6">
              <Clock aria-hidden className="size-6 text-navy-900" />
              <h3 className="mt-3 text-lg font-medium">Horario</h3>
              <ul className="mt-2 space-y-1 text-[15px] text-ink-soft">
                {site.hours.map((h) => (
                  <li key={h.days}>
                    {h.days}: {h.time}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <FaqSection items={preguntas} />

      <section className="pb-16 sm:pb-24 lg:pb-28">
        <div className="container-site">
          <h2 className="text-2xl font-medium sm:text-3xl">También trabajamos en</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {otras.map((z) => (
              <li key={z.slug}>
                <Link
                  href={`/cristaleria/${z.slug}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-navy-900/15 bg-cream-50 px-3.5 text-sm text-navy-900 transition-colors hover:border-navy-900/40"
                >
                  Cristalería en {z.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
