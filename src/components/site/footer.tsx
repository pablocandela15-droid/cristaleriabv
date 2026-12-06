import Link from "next/link";
import { cacheLife } from "next/cache";
import { ArrowUpRight, Calculator, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { SuscripcionPie } from "@/components/newsletter/suscripcion-pie";
import { mainNav, mapsLink, whatsappLink } from "@/content/site";
import { leerNewsletterActiva, obtenerWeb } from "@/lib/web/datos";
import { navVisible } from "@/lib/web/mezclar";
import { zonas } from "@/content/zonas";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const legal = [
  { href: "/aviso-legal", label: "Aviso legal" },
  { href: "/privacidad", label: "Privacidad" },
  { href: "/cookies", label: "Cookies" },
];

const heading = "text-xs font-medium uppercase tracking-[0.16em] text-gold-300";
const link = "inline-flex min-h-10 items-center text-[15px] text-cream-100/75 transition-colors hover:text-cream-100";

/**
 * Pie de página: marca y accesos rápidos, navegación, servicios y contacto en
 * columnas alineadas; debajo, la barra legal. Arriba del todo, la suscripción a
 * la newsletter, solo si se puede apuntar alguien (leerNewsletterActiva: con las
 * variables de Supabase y la newsletter configurada en el panel); si no, el pie
 * queda como siempre.
 */
export async function Footer() {
  const [{ site, services, secciones }, newsletter] = await Promise.all([obtenerWeb(), leerNewsletterActiva()]);
  const weekdays = site.hours[0];
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-cream-100">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 size-[34rem] rounded-full bg-navy-700/25 blur-3xl" />

      <div className="container-site relative pt-16 sm:pt-20">
        {newsletter && (
          <section
            aria-labelledby="newsletter-titulo"
            className="mb-14 grid gap-6 rounded-2xl border border-cream-200/10 bg-navy-900/50 p-6 sm:mb-16 sm:p-8 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-10"
          >
            <div className="max-w-md">
              <h2 id="newsletter-titulo" className={heading}>
                Novedades por correo
              </h2>
              <p className="mt-3 font-heading text-2xl font-medium leading-tight text-cream-100">Ofertas, trabajos nuevos y consejos</p>
              <p className="mt-2 text-[15px] leading-relaxed text-cream-100/70">
                Te escribimos solo cuando hay algo que contar. Sin spam: cada correo lleva un enlace para darte de baja.
              </p>
            </div>
            <SuscripcionPie />
          </section>
        )}
        <div className="grid gap-12 md:grid-cols-2 md:gap-x-10 lg:grid-cols-[1.3fr_0.8fr_1fr_1.2fr] lg:gap-10">
          {/* Marca */}
          <div className="max-w-sm">
            <Logo tone="light" className="h-14" />
            <p className="mt-5 text-[15px] leading-relaxed text-cream-100/70">
              Cristalería, mamparas, espejos, cerramientos y aluminio en el Baix Vinalopó. Más de {site.yearsExperience} años
              fabricando e instalando a medida desde Crevillente.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {secciones.presupuestos && (
                <Link
                  href="/presupuesto"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-cream-200 px-4 text-sm font-medium text-navy-900 transition-colors hover:bg-cream-300"
                >
                  <Calculator aria-hidden className="size-4" /> Calcular presupuesto
                </Link>
              )}
              <a
                href={whatsappLink("Hola, me gustaría pedir información.", site.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-cream-200/25 px-4 text-sm font-medium text-cream-100 transition-colors hover:border-cream-200/60"
              >
                <MessageCircle aria-hidden className="size-4 text-whatsapp" /> WhatsApp
              </a>
            </div>
          </div>

          {/* Navegación + servicios: dos columnas también en móvil */}
          <div className="grid grid-cols-2 gap-8 md:order-3 md:col-span-2 lg:contents">
            <nav aria-label="Pie de página">
              <h2 className={heading}>Navegación</h2>
              <ul className="mt-4 space-y-0.5">
                <li>
                  <Link href="/" className={link}>
                    Inicio
                  </Link>
                </li>
                {navVisible(mainNav, secciones).map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={link}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <h2 className={heading}>Servicios</h2>
              <ul className="mt-4 space-y-0.5">
                {services.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/servicios/${s.slug}`} className={link}>
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Contacto: en tablet, a la derecha de la marca (sin dejar media fila vacía) */}
          <div className="md:order-2 lg:order-none">
            <h2 className={heading}>Contacto</h2>
            <ul className="mt-4 space-y-3 text-[15px] text-cream-100/75">
              {site.phones.map((p) => (
                <li key={p.tel}>
                  <a href={`tel:${p.tel}`} className="group flex min-h-10 items-center gap-3 transition-colors hover:text-cream-100">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream-200/10 text-gold-300">
                      <Phone aria-hidden className="size-4" />
                    </span>
                    <span>
                      {p.label && <span className="block text-xs text-cream-100/50">{p.label}</span>}
                      <span className="text-cream-100">{p.display}</span>
                    </span>
                  </a>
                </li>
              ))}
              <li>
                <a href={`mailto:${site.email}`} className="flex min-h-10 items-center gap-3 transition-colors hover:text-cream-100">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream-200/10 text-gold-300">
                    <Mail aria-hidden className="size-4" />
                  </span>
                  <span className="break-all">{site.email}</span>
                </a>
              </li>
              <li>
                <a
                  href={mapsLink(site)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 transition-colors hover:text-cream-100"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream-200/10 text-gold-300">
                    <MapPin aria-hidden className="size-4" />
                  </span>
                  <span className="pt-1.5">
                    {site.address.street}
                    <br />
                    {site.address.postalCode} {site.address.city} ({site.address.province})
                    <ArrowUpRight aria-hidden className="ml-1 inline size-3.5 opacity-60 group-hover:opacity-100" />
                  </span>
                </a>
              </li>
              {weekdays && (
                <li className="flex items-start gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-cream-200/10 text-gold-300">
                    <Clock aria-hidden className="size-4" />
                  </span>
                  <span>
                    <span className="block text-xs text-cream-100/50">Horario de oficina</span>
                    {weekdays.days}
                    <br />
                    {weekdays.time}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Zonas: enlaces a las páginas de cada población (búsquedas locales: «cristalería en Elche»…). */}
        <nav aria-label="Zonas donde trabajamos" className="mt-14 sm:mt-16">
          <h2 className={heading}>
            <Link href="/cristaleria" className="hover:text-cream-100">
              Cristalería en
            </Link>
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-0.5">
            {zonas.map((z) => (
              <li key={z.slug}>
                <Link href={`/cristaleria/${z.slug}`} className={link}>
                  {z.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Móvil: pb-8 deja los enlaces legales a la altura de los botones flotantes, entre ambos; desde sm, pb-28 los deja por encima */}
        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-cream-200/10 pb-8 pt-6 text-sm text-cream-100/55 sm:mt-16 sm:flex-row sm:pb-28">
          <p className="text-center sm:text-left">
            © <CopyrightYear /> {site.name}
          </p>
          <ul className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6">
            {legal.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-10 items-center transition-colors hover:text-cream-100">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
