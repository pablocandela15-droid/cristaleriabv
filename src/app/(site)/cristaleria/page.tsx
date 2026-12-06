import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { desplazamiento, textoDesplazamiento, zonas } from "@/content/zonas";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { obtenerWeb } from "@/lib/web/datos";

export const metadata: Metadata = {
  title: "Cristalerías en Alicante y el Baix Vinalopó: dónde trabajamos",
  description:
    "Cristalería en Crevillente, Elche, Santa Pola, Alicante y la Vega Baja. Mamparas, espejos, cerramientos y aluminio a medida, con el coste de desplazamiento de cada población.",
  alternates: { canonical: "/cristaleria" },
};

const comarcas = ["Baix Vinalopó", "l'Alacantí", "Vinalopó Medio", "Vega Baja", "Región de Murcia"];

export default async function ZonasPage() {
  const { site } = await obtenerWeb();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(site, [{ href: "/cristaleria", label: "Zonas" }])} />
      <PageHeader
        eyebrow="Zonas"
        title={["Cristalería en", { em: "Alicante" }, "y el Baix Vinalopó"]}
        intro={`Desde nuestro taller de ${site.address.city} trabajamos en todo el Baix Vinalopó y en buena parte de la provincia de Alicante. La visita técnica es gratis en ${site.address.city}; fuera, 10 € por cada 10 km.`}
        crumbs={[{ href: "/cristaleria", label: "Zonas" }]}
      />
      <section className="pb-16 sm:pb-24">
        <div className="container-site space-y-12">
          {comarcas.map((c) => {
            const lista = zonas.filter((z) => z.comarca === c);
            if (!lista.length) return null;
            return (
              <div key={c}>
                <h2 className="text-2xl font-medium sm:text-3xl">{c}</h2>
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {lista.map((z) => (
                    <Link
                      key={z.slug}
                      href={`/cristaleria/${z.slug}`}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-navy-900/10 bg-cream-50 p-4 transition-colors hover:border-navy-900/30"
                    >
                      <span>
                        <span className="block font-medium text-navy-900">Cristalería en {z.name}</span>
                        <span className="block text-sm text-ink-soft">Visita técnica: {textoDesplazamiento(desplazamiento(z.name))}</span>
                      </span>
                      <ArrowRight aria-hidden className="size-4 shrink-0 text-navy-900 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
          <p className="text-[15px] text-ink-soft">
            ¿Tu población no está en la lista? Trabajamos en más sitios de la provincia de Alicante: pregúntanos sin compromiso.
          </p>
        </div>
      </section>
    </>
  );
}
