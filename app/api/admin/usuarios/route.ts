import { NextResponse } from "next/server";
import { auditar, claveTemporal, exigir, hashClave, ipDe } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const r = await exigir(req, ["superadmin"]);
  if ("error" in r) return r.error;
  const { rows } = await query(
    "select id, nombre, email, rol, activo, ultimo_acceso, creado_en from usuarios order by case rol when 'superadmin' then 0 when 'admin' then 1 else 2 end, nombre");
  return NextResponse.json({ usuarios: rows });
}

// Alta de usuario: el superadmin elige el rol y recibe una clave temporal (se muestra una sola vez).
export async function POST(req: Request) {
  const r = await exigir(req, ["superadmin"], { mutacion: true });
  if ("error" in r) return r.error;
  let b: { nombre?: unknown; email?: unknown; rol?: unknown };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Datos inválidos." }, { status: 400 }); }
  const nombre = typeof b.nombre === "string" ? b.nombre.trim().slice(0, 80) : "";
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase().slice(0, 200) : "";
  const rol = b.rol === "admin" || b.rol === "empleada" ? b.rol : null; // el superadmin no se crea desde el panel
  if (!nombre || !/^[a-z0-9._@+-]{3,80}$/.test(email) || !rol) return NextResponse.json({ error: "Completá nombre, usuario y rol." }, { status: 400 });
  if (email === (process.env.SUPERADMIN_USER ?? "").toLowerCase()) return NextResponse.json({ error: "Ese nombre de usuario está reservado." }, { status: 409 });
  const temporal = claveTemporal();
  try {
    const { rows } = await query<{ id: number }>(
      "insert into usuarios (nombre, email, password_hash, rol, debe_cambiar_clave) values ($1,$2,$3,$4,true) returning id",
      [nombre, email, await hashClave(temporal), rol]);
    await auditar("usuario_creado", r.u.id, `${email} (${rol})`, ipDe(req.headers));
    return NextResponse.json({ id: rows[0].id, claveTemporal: temporal }, { status: 201 });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return NextResponse.json({ error: "Ya existe un usuario con ese nombre de usuario." }, { status: 409 });
    throw e;
  }
}
