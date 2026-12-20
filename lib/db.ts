import { Pool, PoolClient, QueryResultRow } from "pg";

// Un solo pool por proceso (evita abrir conexiones de más al recargar en desarrollo).
const g = globalThis as unknown as { pgPool?: Pool };

export const pool = g.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 15000, idleTimeoutMillis: 30000 });
if (process.env.NODE_ENV !== "production") g.pgPool = pool;

export function query<T extends QueryResultRow = QueryResultRow>(text: string, params?: unknown[]) {
  return pool.query<T>(text, params);
}

// Para operaciones que deben guardarse completas o no guardarse (ej. reservar un turno).
export async function tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// Código de error de Postgres cuando el horario ya está tomado (restricción turnos_sin_superposicion).
export const HORARIO_OCUPADO = "23P01";
