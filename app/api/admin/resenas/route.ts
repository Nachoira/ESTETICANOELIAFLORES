import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { leer, proteger } from "@/lib/api";
import { camposResena } from "@/lib/resenas-validar";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;

export async function GET(req: Request) {
  const r = await exigir(req, [...ROLES]);
  if ("error" in r) return r.error;
  const { rows } = await query(`select id, nombre, texto, estrellas, servicio, visible, to_char(creado_en at time zone 'America/Argentina/Tucuman','YYYY-MM-DD') as fecha from resenas order by orden desc, id desc`);
  return Response.json({ resenas: rows });
}

export async function POST(req: Request) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const o = camposResena(await leer(req), false);
    const { rows } = await query(
      `insert into resenas (nombre, texto, estrellas, servicio, visible, orden) values ($1,$2,$3,$4,$5,(select coalesce(max(orden),0)+1 from resenas)) returning id`,
      [o.nombre, o.texto, o.estrellas, o.servicio, o.visible ?? true]);
    await auditar("resena_creada", r.u.id, `#${rows[0].id}`, ipDe(req.headers));
    return Response.json({ id: rows[0].id }, { status: 201 });
  });
}
