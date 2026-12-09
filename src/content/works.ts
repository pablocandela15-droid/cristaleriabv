import { servicePhotos, type Photo } from "@/content/images";
import { services, type ServiceSlug } from "@/content/services";

/**
 * Galería de trabajos por defecto: primero las fotos reales de la cristalería
 * (public/images/trabajos, encuadradas a 4:3 y retocadas) y después las de stock
 * de referencia. Con Supabase,
 * las fotos que se suben en Web › Fotos del panel a cada tipo de trabajo
 * (`web_albumes` / `web_fotos`) sustituyen las de ese tipo en /trabajos, en la
 * galería de su servicio y en la portada (ver src/lib/web/mezclar.ts). Un tipo
 * sin fotos en el panel sigue con estas. `category` es null para fotos de
 * álbumes sin servicio asociado.
 */
export type Work = { title: string; category: ServiceSlug | null; photo: Photo };

const titles: Record<string, string> = {
  "mamparas/cover.jpg": "Mampara de ducha con tirador negro",
  "mamparas/mampara-marmol-banera.jpg": "Mampara sin perfiles en baño de mármol",
  "mamparas/mampara-perfil-negro.jpg": "Mampara con perfilería negra",
  "espejos/cover.jpg": "Pared de espejo en recibidor",
  "espejos/espejo-bano-lavabos.jpg": "Espejo panorámico de baño",
  "espejos/espejo-recibidor-blanco.jpg": "Espejo de recibidor a medida",
  "cerramientos/cover.jpg": "Cerramiento acristalado con techo de cristal",
  "cerramientos/galeria-acristalada-luminosa.jpg": "Galería acristalada",
  "cerramientos/cerramiento-jardin-exterior.jpg": "Porche acristalado",
  "aluminio/cover.jpg": "Corredera de aluminio de gran formato",
  "aluminio/corredera-dormitorio-jardin.jpg": "Corredera negra de suelo a techo",
  "aluminio/ventanales-casa-piedra.jpg": "Ventanales correderos de aluminio",
  "barandillas/cover.jpg": "Barandilla de vidrio en escalera",
  "barandillas/escalera-interior-barandilla-vidrio.jpg": "Escalera interior con barandilla de vidrio",
  "barandillas/balcones-barandilla-cristal.jpg": "Balcones con barandilla de cristal",
  "armarios/cover.jpg": "Vestidor con puertas de cristal",
  "armarios/vestidor-puertas-espejo.jpg": "Vestidor con puertas de espejo",
  "armarios/armario-puertas-cristal-pasillo.jpg": "Armario con puertas de vidrio mate",
  "domino/cover.jpg": "Tabique de vidrio con perfil negro",
  "domino/cocina-tabique-acero-vidrio.jpg": "Correderas de vidrio junto a la cocina",
  "domino/puerta-vidrio-estriado-verde.jpg": "Puerta con vidrio estriado",
  "otros/cover.jpg": "Cristal cortado a medida",
  "otros/piezas-vidrio-cortadas.jpg": "Piezas de vidrio a medida",
  "otros/mesa-comedor-cristal.jpg": "Tablero de cristal para mesa",
};

/** Fotos reales de trabajos de la cristalería, por tipo y de mejor a peor. */
const real = (category: ServiceSlug, file: string, title: string, alt: string): Work => ({
  title,
  category,
  photo: { src: `/images/trabajos/${file}.webp`, alt },
});

export const realWorks: Work[] = [
  real("mamparas", "mamparas-franjas-acido", "Mampara de ducha con franjas al ácido", "Mampara de ducha de vidrio templado con franjas mateadas en un baño de azulejo beige"),
  real("mamparas", "mamparas-frontal-vinilo", "Mampara frontal con franjas translúcidas", "Mampara de ducha frontal con franjas translúcidas en un baño con zócalo rojo"),
  real("mamparas", "mamparas-ducha-transparente", "Mampara de ducha de vidrio transparente", "Ducha a ras de suelo cerrada con mampara de vidrio transparente"),
  real("espejos", "espejos-bano-led", "Espejo de baño a medida con luz LED", "Gran espejo sobre la encimera de un baño con tira de luz LED"),
  real("espejos", "espejos-bano-moderno", "Espejo y mampara en baño moderno", "Baño moderno con espejo retroiluminado sobre el lavabo y mampara de vidrio con perfil de acero"),
  real("espejos", "espejos-sala-entrenamiento", "Pared de espejo en sala de entrenamiento", "Paño de espejo de gran formato en una sala de entrenamiento con césped artificial"),
  real("cerramientos", "cerramientos-porche-cortina", "Porche cerrado con cortina de cristal", "Porche cerrado con paneles de cristal sin perfiles verticales y techo acristalado"),
  real("cerramientos", "cerramientos-terraza-cortina", "Terraza cerrada con cortina de cristal", "Terraza cubierta con pérgola cerrada por cortina de cristal de suelo a techo"),
  real("cerramientos", "cerramientos-balcon-mar", "Balcón acristalado con vistas al mar", "Balcón cerrado con cortina de cristal y barandilla de vidrio mate, con vistas al mar"),
  real("aluminio", "aluminio-corredera-negra", "Corredera de aluminio negro de gran formato", "Ventanal corredero de aluminio negro abierto a una terraza"),
  real("barandillas", "barandillas-balcon-corrido", "Barandilla de vidrio en balcón corrido", "Fachada de vivienda con balcón corrido y barandilla de vidrio con pasamanos de acero"),
  real("barandillas", "barandillas-terraza-mar", "Barandilla de vidrio en terraza con vistas al mar", "Terraza con barandilla de vidrio transparente frente al mar"),
  real("domino", "domino-puerta-doble-negra", "Puerta doble de vidrio con perfil negro", "Divisoria interior de vidrio con fino perfil negro y puertas abatibles en un local"),
  real("domino", "domino-corredera-guia-vista", "Puerta corredera de vidrio con guía vista", "Puerta corredera de vidrio templado colgada de una guía de acero inoxidable"),
  real("domino", "domino-despachos-vinilo", "Despachos con mamparas de vidrio y vinilo", "Despachos de oficina separados con mamparas de vidrio y vinilo decorativo mateado"),
  real("domino", "domino-sala-juntas", "Sala de juntas con divisoria de vidrio", "Sala de juntas cerrada con tabique de vidrio y vinilo mateado"),
  real("otros", "otros-mesa-vidrio-redonda", "Tablero de vidrio redondo para mesa", "Mesa con tablero circular de vidrio templado sobre una base de raíz de madera"),
  real("otros", "otros-vidrio-impreso", "Vidrio impreso decorativo", "Paño de vidrio con impresión fotográfica de una cascada"),
  real("otros", "otros-vitrina-panaderia", "Vitrina de vidrio para panadería", "Mostrador de panadería con vitrina de vidrio y baldas de cristal"),
];

const titleFor = (src: string) => titles[src.replace("/images/services/", "")] ?? "Trabajo de cristalería";

export const works: Work[] = services.flatMap((s) => {
  const p = servicePhotos[s.slug];
  const stock = [p.cover, ...p.gallery].map((photo) => ({ title: titleFor(photo.src), category: s.slug, photo }));
  return [...realWorks.filter((w) => w.category === s.slug), ...stock];
});

/** Selección para la home (una por categoría principal): la mejor foto real de cada una. */
export const featuredWorks: Work[] = (["mamparas", "cerramientos", "barandillas", "domino"] as ServiceSlug[]).map(
  (slug) => realWorks.find((w) => w.category === slug)!,
);
