import { NextResponse } from "next/server";
import { COOKIE, auditar, crearSesion, ipDe, limitar, mismoOrigen, olvidarIntentos, opcionesCookie, verificarClave, verificarSuperadmin } from "@/lib/auth";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
const VENTANA = 15 * 60;

function bloqueado(seg: number) {
  const min = Math.ceil(seg / 60);
  return NextResponse.json({ error: `Demasiados intentos. Probá de nuevo en ${min} minuto${min === 1 ? "" : "s"}.` }, { status: 429, headers: { "Retry-After": String(seg) } });
}

async function manejar(req: Request) {
  if (!mismoOrigen(req)) return NextResponse.json({ error: "Pedido no permitido." }, { status: 403 });
  const ip = ipDe(req.headers);

  // 1) tope por IP, antes de hacer cualquier otra cosa
  const porIp = await limitar(`login-ip:${ip}`, 20, VENTANA, VENTANA);
  if (porIp) return bloqueado(porIp);

  let body: { email?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Datos inválidos." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
  if (!email || !password) return NextResponse.json({ error: "Completá usuario y clave." }, { status: 400 });

  // 2) tope por usuario+IP (5 fallos) y por usuario en general (así no se puede bloquear a Noelia desde otra IP)
  const claveUI = `login-ui:${email}:${ip}`;
  const espera = Math.max(await limitar(claveUI, 5, VENTANA, VENTANA), await limitar(`login-u:${email}`, 40, 3600, 3600));
  if (espera) { await auditar("login_bloqueado", null, email, ip); return bloqueado(espera); }

  // Primero el superadmin (variables de entorno del servidor); si no es él, usuarios de la base.
  let usuarioId: number | null = null, debe = false, esSuper = false;
  if (await verificarSuperadmin(email, password)) { esSuper = true; }
  else {
    const { rows } = await query<{ id: number; password_hash: string; activo: boolean; debe: boolean }>(
      "select id, password_hash, activo, debe_cambiar_clave as debe from usuarios where email = $1", [email]);
    const u = rows[0];
    const ok = await verificarClave(password, u?.password_hash ?? null); // se hace siempre, para que tarde lo mismo
    if (!u || !u.activo || !ok) {
      await auditar("login_fallido", u?.id ?? null, email, ip);
      return NextResponse.json({ error: "Usuario o clave incorrectos." }, { status: 401 });
    }
    usuarioId = u.id; debe = u.debe;
  }

  await olvidarIntentos(claveUI);
  const { token, maxAge } = await crearSesion(esSuper ? null : usuarioId, ip, req.headers.get("user-agent"));
  if (!esSuper) await query("update usuarios set ultimo_acceso = now() where id = $1", [usuarioId]);
  await auditar(esSuper ? "login_superadmin" : "login_ok", usuarioId, esSuper ? email : null, ip);
  const res = NextResponse.json({ ok: true, debeCambiarClave: debe });
  res.cookies.set(COOKIE, token, opcionesCookie(maxAge));
  return res;
}

// Si la base no responde, se avisa con un mensaje claro en lugar de un error 500 genérico.
export async function POST(req: Request) {
  try { return await manejar(req); }
  catch (e) {
    console.error("login: error de base de datos", (e as { code?: string }).code ?? e);
    return NextResponse.json({ error: "No se pudo conectar con la base de datos. Probá de nuevo en un momento." }, { status: 503 });
  }
}
