import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, idDe, proteger } from "@/lib/api";

export const dynamic = "force-dynamic";

// Anular un movimiento cargado por error. Queda registrado en la auditoría.
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, ["superadmin", "admin"], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const d = await query("delete from movimientos where id = $1 returning tipo, monto::float8 as monto, clienta_id, concepto", [id]);
    if (!d.rows[0]) throw new HttpError(404, "No existe ese movimiento.");
    const x = d.rows[0];
    await auditar("movimiento_anulado", r.u.id, `${x.tipo} $${x.monto} clienta ${x.clienta_id} (${x.concepto})`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
