// Ayudas chicas para las APIs del panel: leer el cuerpo, validar y responder errores.
export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export const error = (msg: string, status = 400) => Response.json({ error: msg }, { status });

export async function leer(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    if (b && typeof b === "object" && !Array.isArray(b)) return b as Record<string, unknown>;
  } catch { /* cae al error */ }
  throw new HttpError(400, "Datos inválidos.");
}

export function texto(v: unknown, campo: string, min: number, max: number): string {
  const t = typeof v === "string" ? v.trim().replace(/[ \t]+/g, " ") : "";
  if (t.length < min) throw new HttpError(400, min === 1 ? `Completá ${campo}.` : `${campo}: mínimo ${min} letras.`);
  if (t.length > max) throw new HttpError(400, `${campo}: máximo ${max} letras.`);
  return t;
}
export function textoOpc(v: unknown, campo: string, max: number): string | null {
  if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) return null;
  return texto(v, campo, 1, max);
}
export function entero(v: unknown, campo: string, min: number, max: number): number {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < min || n > max) throw new HttpError(400, `${campo}: ingresá un número entre ${min} y ${max}.`);
  return n;
}
export function enteroOpc(v: unknown, campo: string, min: number, max: number): number | null {
  if (v === null || v === undefined || v === "" || v === 0) return null;
  return entero(v, campo, min, max);
}
export const esFecha = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const esHora = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// Ejecuta un manejador y convierte HttpError y errores de la base en respuestas claras.
export async function proteger(fn: () => Promise<Response>): Promise<Response> {
  try { return await fn(); } catch (e) {
    if (e instanceof HttpError) return error(e.message, e.status);
    const c = (e as { code?: string }).code;
    if (c === "23505") return error("Ya existe un registro con ese dato.", 409);
    if (c === "23503") return error("No se puede por tener datos relacionados.", 409);
    throw e;
  }
}
export const idDe = (v: string) => { const n = Number(v); if (!Number.isInteger(n) || n < 1) throw new HttpError(400, "Identificador inválido."); return n; };
