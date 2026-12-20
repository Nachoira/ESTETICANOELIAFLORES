import { query, tx } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, entero, leer, proteger, texto, textoOpc } from "@/lib/api";
import { normalizarTelefono } from "@/lib/telefono";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;
const CLAVES_PLANTILLA = ["solicitud", "aceptado", "rechazado", "cancelado", "recordatorio"] as const;

export async function GET(req: Request) {
  const r = await exigir(req, [...ROLES]);
  if ("error" in r) return r.error;
  const [c, p] = await Promise.all([
    query("select clave, valor from config where clave in ('negocio','transferencia','agenda')"),
    query("select clave, texto from mensajes_plantilla"),
  ]);
  const v = Object.fromEntries(c.rows.map((x) => [x.clave, x.valor])) as Record<string, any>;
  return Response.json({
    negocio: { nombre: v.negocio?.nombre ?? "", whatsapp: v.negocio?.whatsapp ?? "" },
    transferencia: { alias: v.transferencia?.alias ?? "", cbu: v.transferencia?.cbu ?? "", titular: v.transferencia?.titular ?? "", sena_monto: v.transferencia?.sena_monto ?? null },
    agenda: { intervalo_min: v.agenda?.intervalo_min ?? 30, anticipacion_horas: v.agenda?.anticipacion_horas ?? 2, dias_hacia_adelante: v.agenda?.dias_hacia_adelante ?? 60 },
    plantillas: Object.fromEntries(p.rows.map((x) => [x.clave, x.texto])),
  });
}

async function guardar(c: { query: (t: string, p?: unknown[]) => Promise<unknown> }, clave: string, valor: object) {
  await c.query(
    `insert into config (clave, valor) values ($1,$2) on conflict (clave) do update set valor = config.valor || excluded.valor, actualizado_en = now()`,
    [clave, JSON.stringify(valor)]);
}

export async function PUT(req: Request) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const b = await leer(req);
    const negocio = b.negocio as Record<string, unknown> | undefined;
    const trans = b.transferencia as Record<string, unknown> | undefined;
    const agenda = b.agenda as Record<string, unknown> | undefined;
    const pl = b.plantillas as Record<string, unknown> | undefined;

    const nOut = negocio && (() => {
      const w = String(negocio.whatsapp ?? "").trim();
      let whatsapp = "";
      if (w) {
        const n = normalizarTelefono(w);
        if (!n) throw new HttpError(400, "WhatsApp inválido: con código de área, sin 0 ni 15 (ej. 3811234567).");
        whatsapp = n;
      }
      return { nombre: texto(negocio.nombre, "El nombre del centro", 2, 80), whatsapp };
    })();

    const tOut = trans && (() => {
      const alias = String(trans.alias ?? "").trim();
      if (alias && !/^[A-Za-z0-9._-]{6,30}$/.test(alias)) throw new HttpError(400, "El alias tiene entre 6 y 30 caracteres: letras, números, punto o guion.");
      const cbu = String(trans.cbu ?? "").replace(/\s/g, "");
      if (cbu && !/^\d{22}$/.test(cbu)) throw new HttpError(400, "El CBU/CVU tiene 22 números.");
      const s = trans.sena_monto;
      const sena = s === null || s === undefined || s === "" || s === 0 ? null : entero(s, "La seña", 1, 10_000_000);
      return { alias, cbu, titular: textoOpc(trans.titular, "El titular", 80) ?? "", sena_monto: sena };
    })();

    const aOut = agenda && {
      intervalo_min: entero(agenda.intervalo_min, "El intervalo entre turnos", 10, 120),
      anticipacion_horas: entero(agenda.anticipacion_horas, "El aviso previo", 0, 168),
      dias_hacia_adelante: entero(agenda.dias_hacia_adelante, "Los días hacia adelante", 1, 365),
    };

    const pOut: [string, string][] = [];
    if (pl) for (const k of CLAVES_PLANTILLA) if (k in pl) pOut.push([k, texto(pl[k], `El mensaje "${k}"`, 5, 1000)]);

    await tx(async (c) => {
      if (nOut) await guardar(c, "negocio", nOut);
      if (tOut) await guardar(c, "transferencia", tOut);
      if (aOut) await guardar(c, "agenda", aOut);
      for (const [k, t] of pOut) await c.query("update mensajes_plantilla set texto = $2, actualizado_en = now() where clave = $1", [k, t]);
    });
    await auditar("config_editada", r.u.id, [nOut && "negocio", tOut && "transferencia", aOut && "agenda", pOut.length && "mensajes"].filter(Boolean).join(","), ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
