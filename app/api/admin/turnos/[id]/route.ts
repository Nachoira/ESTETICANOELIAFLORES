import { tx } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { hoyAR } from "@/lib/agenda";

export const dynamic = "force-dynamic";

// Qué cambios de estado están permitidos (el resto se rechaza).
const PERMITIDOS: Record<string, string[]> = {
  pendiente: ["aceptado", "rechazado", "cancelado"],
  aceptado: ["cancelado", "realizado", "ausente"],
};

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, ["superadmin", "admin", "empleada"], { mutacion: true });
  if ("error" in r) return r.error;
  const id = Number(params.id);
  if (!Number.isInteger(id)) return Response.json({ error: "Turno inválido." }, { status: 400 });
  let b: { estado?: unknown; comprobante?: unknown };
  try { b = await req.json(); } catch { return Response.json({ error: "Datos inválidos." }, { status: 400 }); }

  try {
    await tx(async (c) => {
      const { rows } = await c.query(
        `select t.estado, t.precio, t.comprobante, s.precio as precio_servicio, t.clienta_id, s.nombre as servicio,
                (t.inicio at time zone 'America/Argentina/Tucuman')::date > (now() at time zone 'America/Argentina/Tucuman')::date as futuro_dia
           from turnos t join servicios s on s.id = t.servicio_id where t.id = $1 for update of t`, [id]);
      const t = rows[0];
      if (!t) throw Object.assign(new Error("No existe ese turno."), { http: 404 });

      if (typeof b.comprobante === "boolean") {
        await c.query("update turnos set comprobante = $2 where id = $1", [id, b.comprobante]);
        // Al marcar el comprobante de la seña, la seña queda registrada como pago en la cuenta de la clienta (si hay un monto de seña configurado).
        if (b.comprobante !== t.comprobante) {
          if (b.comprobante) {
            const cf = await c.query("select (valor->>'sena_monto')::numeric as sena from config where clave = 'transferencia'");
            const sena = Number(cf.rows[0]?.sena ?? 0);
            if (sena > 0) await c.query(
              `insert into movimientos (clienta_id, turno_id, tipo, concepto, metodo, monto, fecha)
               select $1, $2, 'pago', 'Seña', 'transferencia', $3, $4 where not exists (select 1 from movimientos where turno_id = $2 and tipo = 'pago' and concepto = 'Seña')`,
              [t.clienta_id, id, sena, hoyAR()]);
          } else {
            await c.query("delete from movimientos where turno_id = $1 and tipo = 'pago' and concepto = 'Seña'", [id]);
          }
        }
      }

      if (b.estado !== undefined) {
        const nuevo = String(b.estado);
        if (!(PERMITIDOS[t.estado] ?? []).includes(nuevo)) throw Object.assign(new Error(`Un turno "${t.estado}" no puede pasar a "${nuevo}".`), { http: 409 });
        if ((nuevo === "realizado" || nuevo === "ausente") && t.futuro_dia) throw Object.assign(new Error("Ese turno todavía no llegó."), { http: 409 });
        await c.query("update turnos set estado = $2 where id = $1", [id, nuevo]);
        // Al realizarse, el servicio se carga en la cuenta corriente de la clienta (una sola vez).
        // Si el turno se tomó antes de cargar el precio, se usa el precio actual del servicio.
        const precio = Number(t.precio) > 0 ? Number(t.precio) : Number(t.precio_servicio ?? 0);
        if (nuevo === "realizado" && precio > 0) {
          if (!(Number(t.precio) > 0)) await c.query("update turnos set precio = $2 where id = $1", [id, precio]);
          await c.query(
            `insert into movimientos (clienta_id, turno_id, tipo, concepto, monto, fecha)
             select $1, $2, 'cargo', $3, $4, $5 where not exists (select 1 from movimientos where turno_id = $2 and tipo = 'cargo')`,
            [t.clienta_id, id, t.servicio, precio, hoyAR()]);
        }
      }
    });
    if (b.estado !== undefined) await auditar("turno_" + String(b.estado), r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  } catch (e) {
    const x = e as { http?: number; message: string };
    if (x.http) return Response.json({ error: x.message }, { status: x.http });
    throw e;
  }
}
