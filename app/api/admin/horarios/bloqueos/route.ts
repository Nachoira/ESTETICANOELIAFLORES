import { query } from "@/lib/db";
import { aInstante, hoyAR, sumarDias } from "@/lib/agenda";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, esFecha, esHora, leer, proteger, textoOpc } from "@/lib/api";

export const dynamic = "force-dynamic";

// Bloquea un día completo, varios días seguidos (vacaciones) o un tramo horario. Avisa si ya había turnos ahí.
export async function POST(req: Request) {
  const r = await exigir(req, ["superadmin", "admin"], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const b = await leer(req);
    if (!esFecha(b.fecha)) throw new HttpError(400, "Elegí el día.");
    if (b.fecha < hoyAR()) throw new HttpError(400, "No se pueden bloquear días pasados.");
    const motivo = textoOpc(b.motivo, "El motivo", 120) ?? "Bloqueado";
    let inicio: Date, fin: Date;
    if (b.todoElDia !== false) {
      const ultimo = b.fechaFin ? String(b.fechaFin) : b.fecha;
      if (!esFecha(ultimo) || ultimo < b.fecha) throw new HttpError(400, "La fecha final no puede ser anterior a la inicial.");
      if (Date.parse(ultimo) - Date.parse(b.fecha) > 366 * 86400000) throw new HttpError(400, "El bloqueo no puede superar un año.");
      inicio = aInstante(b.fecha, "00:00");
      fin = aInstante(sumarDias(ultimo, 1), "00:00");
    } else {
      if (!esHora(b.desde) || !esHora(b.hasta) || b.hasta <= b.desde) throw new HttpError(400, "Revisá el horario: 'hasta' tiene que ser después de 'desde'.");
      inicio = aInstante(b.fecha, b.desde);
      fin = aInstante(b.fecha, b.hasta);
    }
    const afectados = await query(
      "select count(*)::int as n from turnos where estado in ('pendiente','aceptado') and tstzrange(inicio, fin, '[)') && tstzrange($1::timestamptz, $2::timestamptz, '[)')", [inicio, fin]);
    const { rows } = await query("insert into bloqueos (desde, hasta, motivo) values ($1,$2,$3) returning id", [inicio, fin, motivo]);
    await auditar("bloqueo_creado", r.u.id, `#${rows[0].id} ${b.fecha}`, ipDe(req.headers));
    return Response.json({ id: rows[0].id, turnosAfectados: afectados.rows[0].n }, { status: 201 });
  });
}
