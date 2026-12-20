import { ipDe, limitar } from "@/lib/auth";
import { query } from "@/lib/db";
import { calcularDias, cargarContexto, fechasConsultables } from "@/lib/agenda";

export const dynamic = "force-dynamic";

// GET /api/turnos/disponibilidad?servicio=1  ->  { dias: { "2027-01-05": [{ h: "09:00", libre: true }, ...] } }
export async function GET(req: Request) {
  const espera = await limitar(`disp-ip:${ipDe(req.headers)}`, 90, 60, 120);
  if (espera) return Response.json({ error: "Demasiadas consultas. Esperá un momento." }, { status: 429, headers: { "Retry-After": String(espera) } });
  const id = Number(new URL(req.url).searchParams.get("servicio"));
  if (!Number.isInteger(id)) return Response.json({ error: "Servicio inválido" }, { status: 400 });
  try {
    const s = await query("select id, nombre, duracion_min from servicios where id = $1 and visible", [id]);
    if (!s.rows[0]) return Response.json({ error: "Servicio no encontrado" }, { status: 404 });
    const ctx = await cargarContexto({ query });
    const dias = calcularDias(ctx, s.rows[0].duracion_min, fechasConsultables(ctx));
    return Response.json({ servicio: s.rows[0], dias });
  } catch {
    return Response.json({ error: "No se pudo consultar la agenda" }, { status: 500 });
  }
}
