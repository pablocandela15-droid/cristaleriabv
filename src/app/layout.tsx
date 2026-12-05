import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import localFont from "next/font/local";
import { negocioJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { leerNewsletterActiva, leerTarifas, obtenerWeb } from "@/lib/web/datos";
import { WebProvider } from "@/components/site/web-provider";
import { ActividadWeb } from "@/components/site/actividad-web";
import { AnaliticaVercel } from "@/components/site/analitica-vercel";
import { Providers } from "./providers";
import "./globals.css";

const cabinet = localFont({
  variable: "--font-cabinet",
  display: "swap",
  src: [
    { path: "../fonts/CabinetGrotesk-400.woff2", weight: "400" },
    { path: "../fonts/CabinetGrotesk-500.woff2", weight: "500" },
    { path: "../fonts/CabinetGrotesk-700.woff2", weight: "700" },
    { path: "../fonts/CabinetGrotesk-800.woff2", weight: "800" },
  ],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { site, photos } = await obtenerWeb();
  return {
    metadataBase: new URL(site.url),
    title: {
      default: `Cristalería en Crevillente, Elche y Alicante | ${site.name}`,
      template: `%s | ${site.name}`,
    },
    description: site.description,
    keywords: [
      "cristalería",
      "cristalerías Alicante",
      "cristalería Baix Vinalopó",
      "cristalería Elche",
      "cristalería Crevillente",
      "mamparas",
      "espejos",
      "cerramientos",
      "aluminio",
      "barandillas de vidrio",
      "Crevillente",
      "Baix Vinalopó",
      "Elche",
      "cristaleros",
    ],
    openGraph: {
      type: "website",
      locale: "es_ES",
      siteName: site.name,
      title: `${site.name} | Cristalería en Crevillente, Elche y Alicante`,
      description: site.description,
      images: [{ url: photos.hero.src, alt: photos.hero.alt }],
    },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: "/" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a2a48",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [{ site, services, faqs, secciones }, tarifas, newsletter] = await Promise.all([obtenerWeb(), leerTarifas(), leerNewsletterActiva()]);
  return (
    // data-scroll-behavior="smooth": el scroll suave solo se usa dentro de la página;
    // al cambiar de página Next.js lo desactiva y la nueva página empieza arriba.
    <html
      lang="es"
      data-scroll-behavior="smooth"
      className={`${cabinet.variable} ${instrument.variable} ${fraunces.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        {/* Datos estructurados del negocio y la web (con los datos del panel): src/lib/seo/jsonld.tsx */}
        <JsonLd data={negocioJsonLd(site, services)} />
        <WebProvider value={{ site, services, faqs, tarifas, newsletter, secciones }}>
          <Providers>{children}</Providers>
        </WebProvider>
        {/* Actividad para Logs y Tráfico web del panel (sin cookies; solo con NEXT_PUBLIC_SUPABASE_URL). */}
        <ActividadWeb />
        {/* Vercel Web Analytics (visitas sin cookies) para Tráfico web: solo en Vercel, donde existe /_vercel/insights. */}
        {process.env.VERCEL === "1" && <AnaliticaVercel />}
      </body>
    </html>
  );
}
