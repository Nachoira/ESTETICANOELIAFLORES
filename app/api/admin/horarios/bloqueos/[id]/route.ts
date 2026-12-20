import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, idDe, proteger } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, ["superadmin", "admin"], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const d = await query("delete from bloqueos where id = $1 returning id", [id]);
    if (!d.rows[0]) throw new HttpError(404, "No existe ese bloqueo.");
    await auditar("bloqueo_borrado", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
