import { query } from "@/lib/db";
import { hoyAR } from "@/lib/agenda";
import { exigir } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Resumen de cuentas corrientes: solo admin y superadmin (la empleada no ve montos).
export async function GET(req: Request) {
  const r = await exigir(req, ["superadmin", "admin"]);
  if ("error" in r) return r.error;
  const mes = hoyAR().slice(0, 7) + "-01";
  const [filas, cobrado] = await Promise.all([
    query(`select s.clienta_id as id, s.nombre, s.telefono, s.cargos::float8 as cargos, s.pagos::float8 as pagos, s.saldo::float8 as saldo
             from saldos_clientas s where exists (select 1 from movimientos m where m.clienta_id = s.clienta_id)
            order by s.saldo desc, s.nombre`),
    query("select coalesce(sum(monto),0)::float8 as total from movimientos where tipo = 'pago' and fecha >= $1::date", [mes]),
  ]);
  const deudoras = filas.rows.filter((x) => x.saldo > 0);
  return Response.json({
    filas: filas.rows,
    cobradoMes: cobrado.rows[0].total,
    porCobrar: deudoras.reduce((a, x) => a + x.saldo, 0),
    deudoras: deudoras.length,
  });
}
