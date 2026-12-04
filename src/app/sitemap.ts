import type { MetadataRoute } from "next";
import { services } from "@/content/services";
import { site } from "@/content/site";
import { obtenerWeb } from "@/lib/web/datos";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { secciones } = await obtenerWeb();
  const pages = ["", ...(secciones.presupuestos ? ["/presupuesto"] : []), "/servicios", "/trabajos", "/nosotros", "/contacto"];
  return [
    ...pages.map((p) => ({ url: `${site.url}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.8 })),
    ...services.map((s) => ({ url: `${site.url}/servicios/${s.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
