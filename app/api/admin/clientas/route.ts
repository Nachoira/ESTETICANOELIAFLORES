import { query } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, leer, proteger, texto, textoOpc } from "@/lib/api";
import { normalizarTelefono } from "@/lib/telefono";

export const dynamic = "force-dynamic";
const TZ = "America/Argentina/Tucuman";

// La empleada ve a las clientas pero no los montos: el saldo solo se trae para admin y superadmin.
export async function GET(req: Request) {
  const r = await exigir(req, ["superadmin", "admin", "empleada"]);
  if ("error" in r) return r.error;
  const conSaldo = r.u.rol !== "empleada";
  const { rows } = await query(
    `select c.id, c.nombre, c.telefono, c.notas,
            (select count(*)::int from turnos t where t.clienta_id = c.id and t.estado = 'realizado') as visitas,
            (select to_char(max(t.inicio) at time zone '${TZ}', 'YYYY-MM-DD') from turnos t where t.clienta_id = c.id and t.estado = 'realizado') as ultima
            ${conSaldo ? ", coalesce(s.saldo,0)::float8 as saldo" : ""}
       from clientas c ${conSaldo ? "left join saldos_clientas s on s.clienta_id = c.id" : ""}
      order by c.nombre limit 5000`);
  return Response.json({ clientas: rows });
}

export async function POST(req: Request) {
  const r = await exigir(req, ["superadmin", "admin", "empleada"], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const b = await leer(req);
    const nombre = texto(b.nombre, "El nombre", 2, 80);
    const tel = normalizarTelefono(String(b.telefono ?? ""));
    if (!tel) throw new HttpError(400, "WhatsApp inválido: con código de área, sin 0 ni 15 (ej. 3811234567).");
    const notas = textoOpc(b.notas, "Las notas", 1000);
    const dup = await query("select nombre from clientas where telefono = $1", [tel]);
    if (dup.rows[0]) throw new HttpError(409, `Ese WhatsApp ya pertenece a ${dup.rows[0].nombre}.`);
    const { rows } = await query("insert into clientas (nombre, telefono, notas) values ($1,$2,$3) returning id", [nombre, tel, notas]);
    await auditar("clienta_creada", r.u.id, `#${rows[0].id}`, ipDe(req.headers));
    return Response.json({ id: rows[0].id }, { status: 201 });
  });
}
