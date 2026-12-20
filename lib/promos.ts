// Promociones vigentes para mostrar en la web (la home las va a consumir al armar el diseño final).
import { query } from "@/lib/db";
import { hoyAR } from "@/lib/agenda";
import { slugify } from "@/lib/slug";

export interface PromoWeb { id: number; titulo: string; descripcion: string | null; precio: number | null; servicio: string | null; servicioSlug: string | null; hasta: string | null }

export async function promosVigentes(): Promise<PromoWeb[]> {
  const hoy = hoyAR();
  const { rows } = await query<Omit<PromoWeb, "servicioSlug">>(
    `select p.id, p.titulo, p.descripcion, p.precio::float8 as precio, s.nombre as servicio, to_char(p.hasta,'YYYY-MM-DD') as hasta
       from promociones p left join servicios s on s.id = p.servicio_id and s.visible
      where p.visible and (p.desde is null or p.desde <= $1::date) and (p.hasta is null or p.hasta >= $1::date)
      order by p.orden desc, p.id desc`, [hoy]);
  return rows.map((x) => ({ ...x, servicioSlug: x.servicio ? slugify(x.servicio) : null }));
}
