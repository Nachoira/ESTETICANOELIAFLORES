import { HORARIO_OCUPADO, query, tx } from "@/lib/db";
import { aInstante, hoyAR } from "@/lib/agenda";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { normalizarTelefono } from "@/lib/telefono";

export const dynamic = "force-dynamic";
const TZ = "America/Argentina/Tucuman";
const ROLES = ["superadmin", "admin", "empleada"] as const;

// Todo lo que necesita la pantalla de Turnos y la Agenda en una sola consulta.
export async function GET(req: Request) {
  const r = await exigir(req, [...ROLES]);
  if ("error" in r) return r.error;
  const [turnos, clientas, servicios, plantillas, horarios, bloqueos, saldo] = await Promise.all([
    query(`select t.id, t.clienta_id as "clientaId", c.nombre, c.telefono, c.notas, t.servicio_id as "servicioId", s.nombre as servicio,
                  s.duracion_min as duracion, t.precio::float8 as precio, t.estado, t.origen, t.comprobante,
                  to_char(t.inicio at time zone '${TZ}', 'YYYY-MM-DD') as fecha,
                  to_char(t.inicio at time zone '${TZ}', 'HH24:MI') as hora,
                  to_char(t.fin at time zone '${TZ}', 'HH24:MI') as fin
             from turnos t join clientas c on c.id = t.clienta_id join servicios s on s.id = t.servicio_id
            where t.inicio >= now() - interval '60 days' or t.estado in ('pendiente','aceptado')
            order by t.inicio limit 1500`),
    query(`select id, nombre, telefono from clientas order by nombre limit 3000`),
    query(`select id, nombre, duracion_min as duracion, precio::float8 as precio from servicios where visible order by orden, nombre`),
    query(`select clave, texto from mensajes_plantilla`),
    query(`select dia_semana as dia, to_char(hora_desde,'HH24:MI') as desde, to_char(hora_hasta,'HH24:MI') as hasta from horarios_atencion where activo order by dia_semana, hora_desde`),
    query(`select id, to_char(desde at time zone '${TZ}', 'YYYY-MM-DD HH24:MI') as desde, to_char(hasta at time zone '${TZ}', 'YYYY-MM-DD HH24:MI') as hasta, coalesce(motivo,'') as motivo
             from bloqueos where hasta > now() - interval '7 days' order by desde`),
    r.u.rol === "empleada" ? Promise.resolve(null) : query(`select coalesce(sum(saldo) filter (where saldo > 0),0)::float8 as debe from saldos_clientas`),
  ]);
  return Response.json({
    hoy: hoyAR(), turnos: turnos.rows, clientas: clientas.rows, servicios: servicios.rows,
    plantillas: Object.fromEntries(plantillas.rows.map((p) => [p.clave, p.texto])),
    horarios: horarios.rows, bloqueos: bloqueos.rows,
    porCobrar: saldo ? saldo.rows[0].debe : null, // la empleada no ve montos de cuentas
  });
}

// Turno cargado a mano desde el panel (queda confirmado). La base impide que se pise con otro turno.
export async function POST(req: Request) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: "Datos inválidos." }, { status: 400 }); }
  const servicioId = Number(b.servicioId);
  const fecha = String(b.fecha ?? ""), hora = String(b.hora ?? "");
  if (!Number.isInteger(servicioId)) return Response.json({ error: "Elegí un servicio." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) return Response.json({ error: "Elegí día y hora." }, { status: 400 });
  if (fecha < hoyAR()) return Response.json({ error: "No se pueden cargar turnos en días pasados." }, { status: 400 });

  const nueva = b.nueva as { nombre?: unknown; telefono?: unknown } | undefined;
  let nombre = "", telefono: string | null = null, clientaId = Number(b.clientaId);
  if (nueva) {
    nombre = String(nueva.nombre ?? "").trim().replace(/\s+/g, " ");
    telefono = normalizarTelefono(String(nueva.telefono ?? ""));
    if (nombre.length < 2 || nombre.length > 80) return Response.json({ error: "Escribí el nombre de la clienta." }, { status: 400 });
    if (!telefono) return Response.json({ error: "WhatsApp inválido: con código de área, sin 0 ni 15 (ej. 3811234567)." }, { status: 400 });
  } else if (!Number.isInteger(clientaId)) return Response.json({ error: "Elegí una clienta." }, { status: 400 });

  try {
    const id = await tx(async (c) => {
      const s = await c.query("select duracion_min, precio from servicios where id = $1", [servicioId]);
      if (!s.rows[0]) throw Object.assign(new Error("Ese servicio no existe."), { http: 404 });
      if (nueva) {
        const cl = await c.query(`insert into clientas (nombre, telefono) values ($1,$2) on conflict (telefono) do update set telefono = excluded.telefono returning id`, [nombre, telefono]);
        clientaId = cl.rows[0].id;
      } else if (!(await c.query("select 1 from clientas where id = $1", [clientaId])).rows[0]) throw Object.assign(new Error("No existe esa clienta."), { http: 404 });
      const inicio = aInstante(fecha, hora);
      const fin = new Date(inicio.getTime() + s.rows[0].duracion_min * 60_000);
      const t = await c.query(
        "insert into turnos (clienta_id, servicio_id, inicio, fin, precio, estado, origen) values ($1,$2,$3,$4,$5,'aceptado','panel') returning id",
        [clientaId, servicioId, inicio, fin, s.rows[0].precio]);
      return t.rows[0].id as number;
    });
    await auditar("turno_creado", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    const x = e as { code?: string; http?: number; message: string };
    if (x.code === HORARIO_OCUPADO) return Response.json({ error: "Ese horario se superpone con otro turno." }, { status: 409 });
    if (x.http) return Response.json({ error: x.message }, { status: x.http });
    throw e;
  }
}
