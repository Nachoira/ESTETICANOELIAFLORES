import { query } from "@/lib/db";
import { exigir } from "@/lib/auth";

export const dynamic = "force-dynamic";
const TZ = "America/Argentina/Tucuman";

// Registro de actividad (quién entró, quién falló, qué se cambió): solo el superadmin.
export async function GET(req: Request) {
  const r = await exigir(req, ["superadmin"]);
  if ("error" in r) return r.error;
  const { rows } = await query(
    `select a.id, to_char(a.cuando at time zone '${TZ}', 'YYYY-MM-DD HH24:MI') as cuando, a.evento, a.detalle, a.ip, u.nombre as usuario
       from auditoria a left join usuarios u on u.id = a.usuario_id order by a.id desc limit 150`);
  return Response.json({ eventos: rows });
}
