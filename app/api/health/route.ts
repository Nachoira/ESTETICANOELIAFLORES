import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

// Prueba de conexión. Se puede borrar cuando el sistema esté en producción.
export async function GET() {
  try {
    const r = await query<{ n: string }>("select count(*)::text as n from servicios");
    return Response.json({ ok: true, servicios: Number(r.rows[0].n) });
  } catch {
    return Response.json({ ok: false, error: "No se pudo conectar a la base de datos" }, { status: 500 });
  }
}
