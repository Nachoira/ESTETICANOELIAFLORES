import { whatsappDelNegocio } from "@/lib/negocio-wsp";
import { query, tx, HORARIO_OCUPADO } from "@/lib/db";
import { aInstante, calcularDias, cargarContexto, fechasConsultables } from "@/lib/agenda";
import { ipDe, limitar, mismoOrigen } from "@/lib/auth";
import { normalizarTelefono } from "@/lib/telefono";
import { armarMensaje, fechaLarga, linkWhatsApp } from "@/lib/mensajes";

export const dynamic = "force-dynamic";

const MAX_TURNOS_ACTIVOS = 3; // por clienta, para evitar abusos

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// POST /api/turnos  { servicioId, fecha: "2027-01-05", hora: "10:00", nombre, telefono }
export async function POST(req: Request) {
  if (!mismoOrigen(req)) return Response.json({ error: "Solicitud no permitida" }, { status: 403 });
  // Anti-spam: máximo 6 pedidos cada 10 minutos desde la misma conexión.
  const espera = await limitar(`turno-ip:${ipDe(req.headers)}`, 6, 600, 900);
  if (espera) return Response.json({ error: "Hiciste muchos pedidos seguidos. Probá de nuevo en unos minutos." }, { status: 429, headers: { "Retry-After": String(espera) } });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return Response.json({ error: "Solicitud inválida" }, { status: 400 }); }

  const servicioId = Number(b.servicioId);
  const fecha = String(b.fecha ?? "");
  const hora = String(b.hora ?? "");
  const nombre = String(b.nombre ?? "").trim().replace(/\s+/g, " ");
  const telefono = normalizarTelefono(String(b.telefono ?? ""));

  if (!Number.isInteger(servicioId)) return Response.json({ error: "Elegí un servicio" }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) return Response.json({ error: "Elegí fecha y horario" }, { status: 400 });
  if (nombre.length < 2 || nombre.length > 80) return Response.json({ error: "Escribí tu nombre" }, { status: 400 });
  if (!telefono) return Response.json({ error: "Escribí tu WhatsApp con código de área, sin 0 ni 15 (ej. 3811234567)" }, { status: 400 });

  try {
    const turno = await tx(async (c) => {
      const s = await c.query("select id, nombre, duracion_min, precio from servicios where id = $1 and visible", [servicioId]);
      const servicio = s.rows[0];
      if (!servicio) throw new HttpError(404, "Ese servicio ya no está disponible");

      const ctx = await cargarContexto(c);
      if (!fechasConsultables(ctx).includes(fecha)) throw new HttpError(400, "Esa fecha no está disponible");
      const slot = calcularDias(ctx, servicio.duracion_min, [fecha])[fecha]?.find((x) => x.h === hora);
      if (!slot) throw new HttpError(400, "Ese horario no está disponible");
      if (!slot.libre) throw new HttpError(409, "Ese horario ya fue tomado. Elegí otro.");

      // Si ya existe la clienta (mismo WhatsApp) se conserva su nombre original.
      const cl = await c.query(
        `insert into clientas (nombre, telefono) values ($1, $2)
         on conflict (telefono) do update set telefono = excluded.telefono returning id, nombre`,
        [nombre, telefono]
      );
      const clienta = cl.rows[0];

      const activos = await c.query(
        "select count(*)::int as n from turnos where clienta_id = $1 and estado in ('pendiente','aceptado') and fin > now()",
        [clienta.id]
      );
      if (activos.rows[0].n >= MAX_TURNOS_ACTIVOS)
        throw new HttpError(429, "Ya tenés varios turnos pendientes. Esperá la confirmación o escribinos por WhatsApp.");

      const inicio = aInstante(fecha, hora);
      const fin = new Date(inicio.getTime() + servicio.duracion_min * 60_000);
      try {
        const t = await c.query(
          "insert into turnos (clienta_id, servicio_id, inicio, fin, precio, origen) values ($1,$2,$3,$4,$5,'web') returning id",
          [clienta.id, servicio.id, inicio, fin, servicio.precio]
        );
        return { id: t.rows[0].id as number, servicio: servicio.nombre as string, nombre: clienta.nombre as string, fecha, hora };
      } catch (e) {
        if ((e as { code?: string }).code === HORARIO_OCUPADO) throw new HttpError(409, "Ese horario ya fue tomado. Elegí otro.");
        throw e;
      }
    });

    const [cfg, plantilla] = await Promise.all([
      query("select clave, valor from config where clave in ('negocio','transferencia')"),
      query("select texto from mensajes_plantilla where clave = 'solicitud'"),
    ]);
    const conf = Object.fromEntries(cfg.rows.map((r) => [r.clave as string, r.valor as unknown])) as Record<string, any>;
    const mensaje = armarMensaje(plantilla.rows[0]?.texto ?? "Hola, soy {nombre}. Quiero un turno de {servicio} el {fecha} a las {hora}.", {
      nombre: turno.nombre, servicio: turno.servicio, fecha: fechaLarga(fecha), hora,
    });
    const wa = whatsappDelNegocio(conf.negocio?.whatsapp);
    return Response.json(
      {
        turno: { id: turno.id, servicio: turno.servicio, fecha, fechaLarga: fechaLarga(fecha), hora },
        mensaje,
        whatsappUrl: wa ? linkWhatsApp(wa, mensaje) : null,
        transferencia: conf.transferencia ?? {},
      },
      { status: 201 }
    );
  } catch (e) {
    if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
    return Response.json({ error: "No se pudo reservar el turno. Probá de nuevo." }, { status: 500 });
  }
}
