import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, idDe, leer, proteger } from "@/lib/api";
import { camposResena } from "@/lib/resenas-validar";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const o = camposResena(await leer(req), true);
    const sets: string[] = [], vals: unknown[] = [id];
    for (const [k, v] of Object.entries(o)) { vals.push(v); sets.push(`${k} = $${vals.length}`); }
    if (!sets.length) throw new HttpError(400, "No hay nada para guardar.");
    const u = await query(`update resenas set ${sets.join(", ")} where id = $1 returning id`, vals);
    if (!u.rows[0]) throw new HttpError(404, "No existe esa reseña.");
    await auditar("resena_editada", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const d = await query("delete from resenas where id = $1 returning id", [id]);
    if (!d.rows[0]) throw new HttpError(404, "No existe esa reseña.");
    await auditar("resena_borrada", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
