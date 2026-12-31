// Datos de la home: servicios visibles, promos vigentes y datos del centro, leídos del panel.
import { whatsappDelNegocio } from "@/lib/negocio-wsp";
import { query } from "@/lib/db";
import { promosVigentes, type PromoWeb } from "@/lib/promos";
import { slugify } from "@/lib/slug";
import { servicios as respaldo, site } from "@/lib/site";

export interface ServicioWeb { id: number | null; nombre: string; descripcion: string | null; duracion: number | null; categoria: string | null; imagen: string; slug: string | null }
export interface Negocio { nombre: string; whatsapp: string; direccion: string; horarios: string; instagram: string; facebook: string; mapa: string; sobre: string; cargo: string; presentacion: string; foto: string; resenasUrl: string }
export interface ResenaWeb { id: number; nombre: string; texto: string; estrellas: number; servicio: string | null }
export interface DatosHome { servicios: ServicioWeb[]; promos: PromoWeb[]; negocio: Negocio; categorias: string[]; resenas: ResenaWeb[] }

// Mapa: el código que pegó Noelia o, si no hay, uno armado con la dirección (no necesita clave de Google).
export const mapaSrc = (n: Negocio) => n.mapa || (n.direccion ? `https://www.google.com/maps?q=${encodeURIComponent(n.direccion)}&output=embed` : "");
export const comoLlegar = (n: Negocio) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(n.direccion || n.nombre)}`;

// Foto por servicio: la propia (si se cargó) o una según el tipo de servicio.
export function imagenPara(nombre: string, categoria: string | null, propia?: string | null): string {
  if (propia && (propia.startsWith("/") || propia.startsWith("https://"))) return propia;
  const t = `${nombre} ${categoria ?? ""}`.toLowerCase();
  if (/depila|laser|láser/.test(t)) return "/images/web/depilacion.jpg";
  if (/ceja|pesta|henna|facial|rostro|lifting|laminad|dise/.test(t)) return "/images/web/rostro.jpg";
  if (/masaj|madero|corporal|descontrac/.test(t)) return "/images/web/masaje.jpg";
  return "/images/web/manos.jpg";
}

const VACIO: Negocio = { nombre: site.nombre, whatsapp: "", direccion: "", horarios: "", instagram: "", facebook: "", mapa: "", sobre: "", cargo: "", presentacion: "", foto: "", resenasUrl: "" };

export async function datosHome(): Promise<DatosHome> {
  try {
    const [s, c, promos] = await Promise.all([
      query<{ id: number; nombre: string; descripcion: string | null; duracion: number; categoria: string | null; imagen: string | null }>(`select s.id, s.nombre, s.descripcion, s.duracion_min as duracion, c.nombre as categoria, s.imagen_url as imagen
               from servicios s left join categorias c on c.id = s.categoria_id where s.visible
              order by coalesce(c.orden, 999), c.nombre nulls last, s.orden, s.id`),
      query("select valor from config where clave = 'negocio'"),
      promosVigentes(),
    ]);
    const v = (c.rows[0]?.valor ?? {}) as Partial<Negocio>;
    const negocio: Negocio = { ...VACIO, ...Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === "string")) } as Negocio;
    negocio.whatsapp = whatsappDelNegocio(negocio.whatsapp);
    const servicios: ServicioWeb[] = s.rows.map((x) => ({ ...x, imagen: imagenPara(x.nombre, x.categoria, x.imagen), slug: slugify(x.nombre) }));
    // Las reseñas van aparte: si la tabla todavía no existe, el resto de la web sigue funcionando.
    const resenas = await query<ResenaWeb>("select id, nombre, texto, estrellas, servicio from resenas where visible order by orden desc, id desc limit 12").then((x) => x.rows).catch(() => [] as ResenaWeb[]);
    const categorias = Array.from(new Set(servicios.map((x) => x.categoria).filter(Boolean) as string[]));
    return { servicios, promos, negocio, categorias, resenas };
  } catch {
    // Si la base no responde, la web igual se ve (con los servicios de respaldo).
    return {
      servicios: respaldo.map((x) => ({ id: null, nombre: x.titulo, descripcion: x.texto, duracion: null, categoria: null, imagen: x.img, slug: null })),
      promos: [], negocio: { ...VACIO, whatsapp: whatsappDelNegocio("") }, categorias: [], resenas: [],
    };
  }
}
