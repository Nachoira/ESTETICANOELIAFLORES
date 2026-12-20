// Autenticación: claves con scrypt, sesiones en la base (se guarda solo el hash del token),
// límite de intentos en la base y control de roles. Solo para uso del servidor.
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { query } from "./db";

export type Rol = "superadmin" | "admin" | "empleada";
export interface Usuario { id: number; nombre: string; email: string; rol: Rol; debeCambiarClave: boolean }

export const COOKIE = process.env.NODE_ENV === "production" ? "__Host-sid" : "sid";
const SESION_HORAS = 12; // cierre automático absoluto: a las 12 h hay que volver a entrar

// ---------- Claves ----------
const N = 16384, R = 8, P = 1, LEN = 64;
const scrypt = (pw: string, salt: Buffer, n = N) =>
  new Promise<Buffer>((ok, mal) => scryptCb(pw, salt, LEN, { N: n, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? mal(e) : ok(k))));

export async function hashClave(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const k = await scrypt(pw, salt);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${k.toString("base64")}`;
}

// Hash falso para gastar el mismo tiempo cuando el usuario no existe (evita descubrir qué mails están registrados).
const FALSO = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(LEN).toString("base64");

export async function verificarClave(pw: string, guardado: string | null): Promise<boolean> {
  const partes = (guardado ?? FALSO).split(/[$:]/); // la clave del superadmin va en .env con ":" porque "$" se expande
  if (partes.length !== 6 || partes[0] !== "scrypt") return false;
  const n = Number(partes[1]);
  const k = await scrypt(pw, Buffer.from(partes[4], "base64"), n);
  const esperado = Buffer.from(partes[5], "base64");
  return guardado !== null && k.length === esperado.length && timingSafeEqual(k, esperado);
}

const COMUNES = ["password", "contraseña", "12345678", "123456789", "1234567890", "qwertyuiop", "estetica", "noelia", "admin123"];
export function validarClave(pw: string, email: string): string | null {
  if (pw.length < 10) return "La clave debe tener al menos 10 caracteres.";
  if (pw.length > 200) return "La clave es demasiado larga.";
  const l = pw.toLowerCase();
  if (l === email.toLowerCase() || COMUNES.some((c) => l.includes(c))) return "Esa clave es muy fácil de adivinar.";
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return "La clave debe tener letras y números.";
  return null;
}

export function claveTemporal(): string {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const b = randomBytes(12);
  return Array.from(b, (x) => abc[x % abc.length]).join("") + "7";
}

// ---------- Superadmin (vive en variables de entorno del servidor, no en la base) ----------
// SUPERADMIN_USER + SUPERADMIN_PASSWORD (la clave tal cual, mínimo 10 caracteres).
// Opcional, más seguro: SUPERADMIN_HASH en lugar de la clave en texto (npm run admin:hash).
const claveSuper = () => process.env.SUPERADMIN_PASSWORD ?? "";
export function superadminConfigurado() {
  if (!process.env.SUPERADMIN_USER) return false;
  if (process.env.SUPERADMIN_HASH) return true;
  return claveSuper().length >= 10; // una clave más corta se considera no configurada
}
const huella = (t: string) => createHash("sha256").update(t).digest();
export async function verificarSuperadmin(usuario: string, clave: string): Promise<boolean> {
  if (!superadminConfigurado()) { await verificarClave(clave, null); return false; }
  const userOk = timingSafeEqual(huella(usuario), huella(process.env.SUPERADMIN_USER!.trim().toLowerCase()));
  let claveOk: boolean;
  if (process.env.SUPERADMIN_HASH) claveOk = await verificarClave(clave, process.env.SUPERADMIN_HASH.trim());
  else { claveOk = timingSafeEqual(huella(clave), huella(claveSuper())); await verificarClave(clave, null); } // mismo tiempo en ambos casos
  return userOk && claveOk;
}
const usuarioSuper = (): Usuario => ({ id: 0, nombre: process.env.SUPERADMIN_NAME || "Superadmin", email: process.env.SUPERADMIN_USER!.trim().toLowerCase(), rol: "superadmin", debeCambiarClave: false });

// ---------- Límite de intentos ----------
// Cuenta intentos por clave dentro de una ventana; al pasarse bloquea. Devuelve segundos de espera o 0 si puede seguir.
export async function limitar(clave: string, max: number, ventanaSeg: number, bloqueoSeg: number): Promise<number> {
  const { rows } = await query<{ espera: number }>(
    `insert into limite_intentos as l (clave, cuenta, ventana_inicio) values ($1, 1, now())
     on conflict (clave) do update set
       cuenta = case when l.bloqueado_hasta is not null and l.bloqueado_hasta > now() then l.cuenta
                     when l.ventana_inicio < now() - make_interval(secs => $3) then 1
                     else l.cuenta + 1 end,
       ventana_inicio = case when l.bloqueado_hasta is not null and l.bloqueado_hasta > now() then l.ventana_inicio
                             when l.ventana_inicio < now() - make_interval(secs => $3) then now()
                             else l.ventana_inicio end,
       bloqueado_hasta = case when l.bloqueado_hasta is not null and l.bloqueado_hasta > now() then l.bloqueado_hasta
                              when l.ventana_inicio >= now() - make_interval(secs => $3) and l.cuenta + 1 > $2 then now() + make_interval(secs => $4)
                              else null end
     returning coalesce(ceil(extract(epoch from (bloqueado_hasta - now()))), 0)::int as espera`,
    [clave, max, ventanaSeg, bloqueoSeg]
  );
  return Math.max(0, rows[0]?.espera ?? 0);
}
export async function olvidarIntentos(clave: string) { await query("delete from limite_intentos where clave = $1", [clave]); }

// ---------- Datos del pedido ----------
export function ipDe(h: Headers): string {
  const v = h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "";
  return v.split(",")[0].trim().slice(0, 64) || "desconocida";
}
// Bloquea pedidos que vienen de otro sitio (protección contra CSRF, junto con SameSite=Strict).
export function mismoOrigen(req: Request): boolean {
  // Sec-Fetch-Site lo pone el navegador y una página no puede falsificarlo.
  const sf = req.headers.get("sec-fetch-site");
  if (sf === "cross-site" || sf === "same-site") return false;
  if (sf === "same-origin") return true;
  const o = req.headers.get("origin");
  if (!o) return false;
  try {
    const host = new URL(o).host;
    const validos = [req.headers.get("x-forwarded-host"), req.headers.get("host")]
      .flatMap((h) => (h ?? "").split(",").map((x) => x.trim()))
      .filter(Boolean);
    return validos.includes(host);
  } catch { return false; }
}

export async function auditar(evento: string, usuarioId: number | null, detalle: string | null, ip: string | null) {
  await query("insert into auditoria (usuario_id, evento, detalle, ip) values ($1,$2,$3,$4)", [usuarioId || null, evento, detalle, ip]).catch(() => {});
}

// ---------- Sesiones ----------
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function crearSesion(usuarioId: number | null, ip: string, agente: string | null) {
  const super_ = usuarioId === null;
  const horas = super_ ? 4 : SESION_HORAS; // la del superadmin dura menos (4 h)
  const token = randomBytes(32).toString("base64url");
  await query(
    "insert into sesiones (token_hash, usuario_id, superadmin, expira_en, ip, agente) values ($1,$2,$3, now() + make_interval(hours => $4), $5, $6)",
    [hashToken(token), usuarioId, super_, horas, ip, agente?.slice(0, 200) ?? null]
  );
  await query("delete from sesiones where expira_en < now()");
  return { token, maxAge: horas * 3600 };
}
export function opcionesCookie(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge };
}

export async function usuarioDeToken(token: string | undefined): Promise<Usuario | null> {
  if (!token || token.length > 100) return null;
  const { rows } = await query<{ sup: boolean; id: number | null; nombre: string | null; email: string | null; rol: Rol | null; debe: boolean | null }>(
    `select s.superadmin as sup, u.id, u.nombre, u.email, u.rol, u.debe_cambiar_clave as debe
       from sesiones s left join usuarios u on u.id = s.usuario_id
      where s.token_hash = $1 and s.expira_en > now() and (s.superadmin or u.activo)`,
    [hashToken(token)]
  );
  const r = rows[0];
  if (!r) return null;
  if (r.sup) return superadminConfigurado() ? usuarioSuper() : null; // si se quita de las variables, la sesión deja de valer
  return { id: r.id!, nombre: r.nombre!, email: r.email!, rol: r.rol!, debeCambiarClave: r.debe! };
}
export async function borrarSesion(token: string | undefined) { if (token) await query("delete from sesiones where token_hash = $1", [hashToken(token)]); }

// Usuario de la sesión actual (páginas del servidor).
export async function usuarioActual(): Promise<Usuario | null> {
  return usuarioDeToken(cookies().get(COOKIE)?.value);
}
export function rutaActual(): string { return headers().get("x-pathname") ?? "/admin"; }

// Para las API: devuelve el usuario o una respuesta de error lista para devolver.
export async function exigir(req: Request, roles: Rol[], opts: { mutacion?: boolean } = {}): Promise<{ u: Usuario } | { error: Response }> {
  if (opts.mutacion && !mismoOrigen(req)) return { error: Response.json({ error: "Pedido no permitido." }, { status: 403 }) };
  const token = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  const u = await usuarioDeToken(token);
  if (!u) return { error: Response.json({ error: "Sesión vencida." }, { status: 401 }) };
  if (!roles.includes(u.rol)) return { error: Response.json({ error: "No tenés permiso." }, { status: 403 }) };
  return { u };
}

// Qué rutas del panel puede ver cada rol.
export const RUTAS: Record<string, Rol[]> = {
  "/admin": ["superadmin", "admin", "empleada"],
  "/admin/agenda": ["superadmin", "admin", "empleada"],
  "/admin/clientas": ["superadmin", "admin", "empleada"],
  "/admin/cuentas": ["superadmin", "admin"],
  "/admin/servicios": ["superadmin", "admin"],
  "/admin/promos": ["superadmin", "admin"],
  "/admin/horarios": ["superadmin", "admin"],
  "/admin/config": ["superadmin", "admin"],
  "/admin/usuarios": ["superadmin"],
};
export function puedeVer(rol: Rol, ruta: string): boolean {
  const k = Object.keys(RUTAS).filter((r) => ruta === r || ruta.startsWith(r + "/")).sort((a, b) => b.length - a.length)[0];
  return k ? RUTAS[k].includes(rol) : false;
}
