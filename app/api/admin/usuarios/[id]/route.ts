import { NextResponse } from "next/server";
import { auditar, claveTemporal, exigir, hashClave, ipDe } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

// Cambiar rol, activar/desactivar o restablecer la clave de un usuario. Solo superadmin.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, ["superadmin"], { mutacion: true });
  if ("error" in r) return r.error;
  const id = Number(params.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Usuario inválido." }, { status: 400 });
  let b: { rol?: unknown; activo?: unknown; resetClave?: unknown };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Datos inválidos." }, { status: 400 }); }

  const { rows } = await query<{ rol: string; email: string }>("select rol, email from usuarios where id = $1", [id]);
  const objetivo = rows[0];
  if (!objetivo) return NextResponse.json({ error: "No existe ese usuario." }, { status: 404 });
  // El superadmin no se puede degradar ni desactivar desde el panel (evita quedarse sin acceso).
  if (objetivo.rol === "superadmin" && (b.rol !== undefined || b.activo !== undefined))
    return NextResponse.json({ error: "No se puede modificar al superadmin." }, { status: 400 });

  const ip = ipDe(req.headers);
  let temporal: string | undefined;
  if (b.rol !== undefined) {
    if (b.rol !== "admin" && b.rol !== "empleada") return NextResponse.json({ error: "Rol inválido." }, { status: 400 });
    await query("update usuarios set rol = $2 where id = $1", [id, b.rol]);
    await query("delete from sesiones where usuario_id = $1", [id]); // que el nuevo rol rija ya
    await auditar("rol_cambiado", r.u.id, `${objetivo.email} → ${b.rol}`, ip);
  }
  if (typeof b.activo === "boolean") {
    await query("update usuarios set activo = $2 where id = $1", [id, b.activo]);
    if (!b.activo) await query("delete from sesiones where usuario_id = $1", [id]);
    await auditar(b.activo ? "usuario_activado" : "usuario_desactivado", r.u.id, objetivo.email, ip);
  }
  if (b.resetClave === true) {
    temporal = claveTemporal();
    await query("update usuarios set password_hash = $2, debe_cambiar_clave = true where id = $1", [id, await hashClave(temporal)]);
    await query("delete from sesiones where usuario_id = $1", [id]);
    await auditar("clave_restablecida", r.u.id, objetivo.email, ip);
  }
  return NextResponse.json({ ok: true, claveTemporal: temporal });
}
