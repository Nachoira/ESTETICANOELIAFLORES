// Uso:
//   npm run db:migrate                 crea o actualiza las tablas (no borra datos)
//   npm run db:reset                   BORRA todo y vuelve a crear (pide --force si ya hay turnos)
//   npm run db:seed-dev                agrega horarios y clientas de prueba
import { readFileSync } from "node:fs";
import pg from "pg";

const args = process.argv.slice(2);
const reset = args.includes("--reset");
const force = args.includes("--force");
const seedDev = args.includes("--seed-dev");
const read = (f) => readFileSync(new URL(`../db/${f}`, import.meta.url), "utf8");

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL. Copiá .env.local.example como .env.local y pegá tu cadena de Neon.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();

  if (reset) {
    const hay = await client.query("select to_regclass('public.turnos') as t");
    if (hay.rows[0].t) {
      const n = await client.query("select count(*)::int as n from turnos");
      if (n.rows[0].n > 0 && !force) {
        console.error(`Hay ${n.rows[0].n} turnos cargados. Si de verdad querés borrar todo, agregá --force.`);
        process.exit(1);
      }
    }
    await client.query(read("reset.sql"));
    console.log("Base borrada.");
  }

  await client.query("begin");
  await client.query(read("schema.sql"));
  if (seedDev) await client.query(read("seed-dev.sql"));
  await client.query("commit");

  const { rows } = await client.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by 1"
  );
  console.log("Listo. Tablas y vistas:", rows.map((r) => r.table_name).join(", "));
} catch (e) {
  await client.query("rollback").catch(() => {});
  const partes = [e.message, e.code, ...(e.errors ?? []).map((x) => `${x.code ?? ""} ${x.address ?? ""}:${x.port ?? ""}`.trim())]
    .filter(Boolean);
  console.error("Error:", partes.join(" | ") || String(e));
  if (!e.message || e.code === "ENOTFOUND" || e.code === "ECONNREFUSED" || e.errors) {
    console.error("No se pudo conectar a la base. Revisá DATABASE_URL en .env.local (sin comillas, con la cadena real de Neon).");
  }
  process.exitCode = 1;
} finally {
  await client.end();
}
