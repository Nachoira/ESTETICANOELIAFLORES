import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, leer, proteger } from "@/lib/api";
import { camposPromo } from "@/lib/promos-validar";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;

export async function GET(req: Request) {
  const r = await exigir(req, [...ROLES]);
  if ("error" in r) return r.error;
  const { rows } = await query(
    `select p.id, p.titulo, p.descripcion, p.precio::float8 as precio, p.servicio_id as "servicioId", s.nombre as servicio, p.visible,
            to_char(p.desde,'YYYY-MM-DD') as desde, to_char(p.hasta,'YYYY-MM-DD') as hasta
       from promociones p left join servicios s on s.id = p.servicio_id order by p.orden desc, p.id desc`);
  return Response.json({ promos: rows });
}

export async function POST(req: Request) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const o = camposPromo(await leer(req), false);
    if (o.servicioId && !(await query("select 1 from servicios where id = $1", [o.servicioId])).rows[0]) throw new HttpError(400, "Ese servicio no existe.");
    const { rows } = await query(
      `insert into promociones (titulo, descripcion, precio, servicio_id, desde, hasta, visible, orden)
       values ($1,$2,$3,$4,$5,$6,$7,(select coalesce(max(orden),0)+1 from promociones)) returning id`,
      [o.titulo, o.descripcion, o.precio, o.servicioId, o.desde, o.hasta, o.visible ?? true]);
    await auditar("promo_creada", r.u.id, `#${rows[0].id}`, ipDe(req.headers));
    return Response.json({ id: rows[0].id }, { status: 201 });
  });
}
