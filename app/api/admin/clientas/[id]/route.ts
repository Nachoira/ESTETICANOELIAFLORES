import { query, tx } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, idDe, leer, proteger, texto, textoOpc } from "@/lib/api";
import { normalizarTelefono } from "@/lib/telefono";

export const dynamic = "force-dynamic";
const TZ = "America/Argentina/Tucuman";
const TODOS = ["superadmin", "admin", "empleada"] as const;

// Ficha: datos, turnos y (solo admin) la cuenta corriente.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...TODOS]);
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const conSaldo = r.u.rol !== "empleada";
    const [c, t, m] = await Promise.all([
      query("select id, nombre, telefono, notas from clientas where id = $1", [id]),
      query(`select t.id, s.nombre as servicio, t.estado, t.precio::float8 as precio,
                    to_char(t.inicio at time zone '${TZ}','YYYY-MM-DD') as fecha, to_char(t.inicio at time zone '${TZ}','HH24:MI') as hora
               from turnos t join servicios s on s.id = t.servicio_id where t.clienta_id = $1 order by t.inicio desc limit 200`, [id]),
      conSaldo
        ? query(`select id, tipo, concepto, metodo, monto::float8 as monto, to_char(fecha,'YYYY-MM-DD') as fecha, turno_id as "turnoId"
                   from movimientos where clienta_id = $1 order by fecha desc, id desc limit 300`, [id])
        : Promise.resolve({ rows: [] as any[] }),
    ]);
    if (!c.rows[0]) throw new HttpError(404, "No existe esa clienta.");
    const saldo = conSaldo ? m.rows.reduce((a, x) => a + (x.tipo === "cargo" ? x.monto : -x.monto), 0) : null;
    return Response.json({ clienta: c.rows[0], turnos: t.rows, movimientos: conSaldo ? m.rows : null, saldo });
  });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...TODOS], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const b = await leer(req);
    const sets: string[] = [], vals: unknown[] = [id];
    const add = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
    if ("nombre" in b) add("nombre", texto(b.nombre, "El nombre", 2, 80));
    if ("telefono" in b) {
      const tel = normalizarTelefono(String(b.telefono ?? ""));
      if (!tel) throw new HttpError(400, "WhatsApp inválido: con código de área, sin 0 ni 15 (ej. 3811234567).");
      const dup = await query("select nombre from clientas where telefono = $1 and id <> $2", [tel, id]);
      if (dup.rows[0]) throw new HttpError(409, `Ese WhatsApp ya pertenece a ${dup.rows[0].nombre}.`);
      add("telefono", tel);
    }
    if ("notas" in b) add("notas", textoOpc(typeof b.notas === "string" ? b.notas.replace(/\r/g, "") : b.notas, "Las notas", 1000));
    if (!sets.length) throw new HttpError(400, "No hay nada para guardar.");
    const u = await query(`update clientas set ${sets.join(", ")} where id = $1 returning id`, vals);
    if (!u.rows[0]) throw new HttpError(404, "No existe esa clienta.");
    await auditar("clienta_editada", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}

// Solo se borra una clienta cargada por error: sin turnos ni movimientos.
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, ["superadmin", "admin"], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    await tx(async (c) => {
      const n = await c.query("select (select count(*) from turnos where clienta_id=$1)::int as t, (select count(*) from movimientos where clienta_id=$1)::int as m", [id]);
      if (n.rows[0].t > 0 || n.rows[0].m > 0) throw new HttpError(409, "Esa clienta tiene turnos o movimientos: no se puede borrar.");
      const d = await c.query("delete from clientas where id = $1 returning id", [id]);
      if (!d.rows[0]) throw new HttpError(404, "No existe esa clienta.");
    });
    await auditar("clienta_borrada", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
