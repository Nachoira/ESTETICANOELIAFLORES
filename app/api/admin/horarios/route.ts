import { query, tx } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, esHora, leer, proteger } from "@/lib/api";

export const dynamic = "force-dynamic";
const TZ = "America/Argentina/Tucuman";
const ROLES = ["superadmin", "admin"] as const;

export async function GET(req: Request) {
  const r = await exigir(req, [...ROLES]);
  if ("error" in r) return r.error;
  const [h, b] = await Promise.all([
    query(`select dia_semana as dia, to_char(hora_desde,'HH24:MI') as desde, to_char(hora_hasta,'HH24:MI') as hasta
             from horarios_atencion where activo order by dia_semana, hora_desde`),
    query(`select id, coalesce(motivo,'') as motivo,
                  to_char(desde at time zone '${TZ}','YYYY-MM-DD') as "fechaDesde", to_char(desde at time zone '${TZ}','HH24:MI') as "horaDesde",
                  to_char(hasta at time zone '${TZ}','YYYY-MM-DD') as "fechaHasta", to_char(hasta at time zone '${TZ}','HH24:MI') as "horaHasta"
             from bloqueos where hasta > now() order by desde limit 200`),
  ]);
  return Response.json({ horarios: h.rows, bloqueos: b.rows });
}

const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

// Reemplaza el horario semanal completo. Los turnos ya tomados no se tocan.
export async function PUT(req: Request) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const b = await leer(req);
    if (!Array.isArray(b.dias) || b.dias.length > 7) throw new HttpError(400, "Datos inválidos.");
    const filas: [number, string, string][] = [];
    const vistos = new Set<number>();
    for (const d of b.dias as { dia?: unknown; franjas?: unknown }[]) {
      const dia = d?.dia;
      if (typeof dia !== "number" || !Number.isInteger(dia) || dia < 0 || dia > 6 || vistos.has(dia)) throw new HttpError(400, "Día inválido.");
      vistos.add(dia);
      if (!Array.isArray(d.franjas) || d.franjas.length > 4) throw new HttpError(400, "Cada día admite hasta 4 franjas.");
      const fr = (d.franjas as { desde?: unknown; hasta?: unknown }[]).map((f) => {
        if (!esHora(f?.desde) || !esHora(f?.hasta)) throw new HttpError(400, "Revisá los horarios: formato inválido.");
        if (aMin(f.hasta) <= aMin(f.desde)) throw new HttpError(400, "En cada franja, 'hasta' tiene que ser después de 'desde'.");
        return { desde: f.desde, hasta: f.hasta };
      }).sort((x, y) => aMin(x.desde) - aMin(y.desde));
      for (let i = 1; i < fr.length; i++) if (aMin(fr[i].desde) < aMin(fr[i - 1].hasta)) throw new HttpError(400, "Hay franjas que se superponen en un mismo día.");
      for (const f of fr) filas.push([dia, f.desde, f.hasta]);
    }
    await tx(async (c) => {
      await c.query("delete from horarios_atencion");
      for (const f of filas) await c.query("insert into horarios_atencion (dia_semana, hora_desde, hora_hasta) values ($1,$2,$3)", f);
    });
    await auditar("horarios_editados", r.u.id, `${filas.length} franjas`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
