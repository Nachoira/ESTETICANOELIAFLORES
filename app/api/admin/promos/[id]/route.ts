import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, idDe, leer, proteger } from "@/lib/api";
import { camposPromo } from "@/lib/promos-validar";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const o = camposPromo(await leer(req), true);
    const map: Record<string, string> = { titulo: "titulo", descripcion: "descripcion", precio: "precio", servicioId: "servicio_id", desde: "desde", hasta: "hasta", visible: "visible" };
    const sets: string[] = [], vals: unknown[] = [id];
    for (const [k, v] of Object.entries(o)) { vals.push(v); sets.push(`${map[k]} = $${vals.length}`); }
    if (!sets.length) throw new HttpError(400, "No hay nada para guardar.");
    // Si solo se cambia una de las fechas, la base valida que hasta >= desde (check de la tabla).
    try {
      const u = await query(`update promociones set ${sets.join(", ")} where id = $1 returning id`, vals);
      if (!u.rows[0]) throw new HttpError(404, "No existe esa promo.");
    } catch (e) {
      if ((e as { code?: string }).code === "23514") throw new HttpError(400, "La promo no puede terminar antes de empezar.");
      if ((e as { code?: string }).code === "23503") throw new HttpError(400, "Ese servicio no existe.");
      throw e;
    }
    await auditar("promo_editada", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const d = await query("delete from promociones where id = $1 returning id", [id]);
    if (!d.rows[0]) throw new HttpError(404, "No existe esa promo.");
    await auditar("promo_borrada", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
