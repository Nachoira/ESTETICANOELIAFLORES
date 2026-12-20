import { query } from "@/lib/db";
import { hoyAR } from "@/lib/agenda";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, entero, leer, proteger, textoOpc } from "@/lib/api";

export const dynamic = "force-dynamic";

// Registra un pago (lo que la clienta pagó) o un cargo manual (algo que se le suma a la cuenta).
export async function POST(req: Request) {
  const r = await exigir(req, ["superadmin", "admin"], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const b = await leer(req);
    const clientaId = entero(b.clientaId, "La clienta", 1, 2_000_000_000);
    const tipo = b.tipo === "cargo" ? "cargo" : b.tipo === "pago" ? "pago" : null;
    if (!tipo) throw new HttpError(400, "Tipo de movimiento inválido.");
    const monto = entero(b.monto, "El monto", 1, 10_000_000);
    const metodo = tipo === "pago" ? (["transferencia", "efectivo", "otro"].includes(String(b.metodo)) ? String(b.metodo) : "transferencia") : null;
    const concepto = textoOpc(b.concepto, "El concepto", 120) ?? (tipo === "pago" ? "Pago" : "Cargo");
    const ok = await query("select 1 from clientas where id = $1", [clientaId]);
    if (!ok.rows[0]) throw new HttpError(404, "No existe esa clienta.");
    const { rows } = await query(
      "insert into movimientos (clienta_id, tipo, concepto, metodo, monto, fecha) values ($1,$2,$3,$4,$5,$6) returning id",
      [clientaId, tipo, concepto, metodo, monto, hoyAR()]); // la fecha se toma de la hora de Tucumán, no del reloj de la base
    await auditar("movimiento_" + tipo, r.u.id, `#${rows[0].id} clienta ${clientaId} $${monto}`, ipDe(req.headers));
    return Response.json({ id: rows[0].id }, { status: 201 });
  });
}
