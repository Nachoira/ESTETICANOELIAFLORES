import { NextResponse } from "next/server";
import { auditar, exigir, hashClave, ipDe, limitar, validarClave, verificarClave } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

// Cambio de clave propio. Cierra todas las demás sesiones del usuario.
export async function POST(req: Request) {
  const r = await exigir(req, ["superadmin", "admin", "empleada"], { mutacion: true });
  if ("error" in r) return r.error;
  if (r.u.rol === "superadmin") return NextResponse.json({ error: "La clave del superadmin se cambia en el servidor (variables de entorno)." }, { status: 400 });
  const ip = ipDe(req.headers);
  const espera = await limitar(`clave:${r.u.id}`, 5, 900, 900);
  if (espera) return NextResponse.json({ error: "Demasiados intentos. Esperá unos minutos." }, { status: 429, headers: { "Retry-After": String(espera) } });

  let b: { actual?: unknown; nueva?: unknown };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Datos inválidos." }, { status: 400 }); }
  const actual = typeof b.actual === "string" ? b.actual : "";
  const nueva = typeof b.nueva === "string" ? b.nueva : "";
  const { rows } = await query<{ password_hash: string }>("select password_hash from usuarios where id = $1", [r.u.id]);
  if (!(await verificarClave(actual, rows[0]?.password_hash ?? null))) return NextResponse.json({ error: "La clave actual no es correcta." }, { status: 400 });
  const mal = validarClave(nueva, r.u.email);
  if (mal) return NextResponse.json({ error: mal }, { status: 400 });
  if (nueva === actual) return NextResponse.json({ error: "La clave nueva tiene que ser distinta." }, { status: 400 });

  await query("update usuarios set password_hash = $2, debe_cambiar_clave = false where id = $1", [r.u.id, await hashClave(nueva)]);
  const token = req.headers.get("cookie")?.split(/;\s*/).find((c) => /^(__Host-)?sid=/.test(c))?.split("=")[1];
  await query("delete from sesiones where usuario_id = $1 and token_hash <> encode(sha256($2::bytea), 'hex')", [r.u.id, Buffer.from(token ?? "")]);
  await auditar("clave_cambiada", r.u.id, null, ip);
  return NextResponse.json({ ok: true });
}
