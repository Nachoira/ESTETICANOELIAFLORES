import { query, tx } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { leer, proteger } from "@/lib/api";
import { camposServicio, categoriaId, chequearSlug } from "@/lib/servicios";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;

export async function GET(req: Request) {
  const r = await exigir(req, [...ROLES]);
  if ("error" in r) return r.error;
  const [s, c] = await Promise.all([
    query(`select s.id, s.nombre, s.descripcion, s.duracion_min as duracion, s.precio::float8 as precio, s.visible,
                  c.nombre as categoria, (select count(*)::int from turnos t where t.servicio_id = s.id) as turnos
             from servicios s left join categorias c on c.id = s.categoria_id
            order by coalesce(c.orden, 999), c.nombre nulls last, s.orden, s.id`),
    query(`select nombre from categorias order by orden, nombre`),
  ]);
  return Response.json({ servicios: s.rows, categorias: c.rows.map((x) => x.nombre) });
}

export async function POST(req: Request) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const o = camposServicio(await leer(req), false);
    const id = await tx(async (c) => {
      await chequearSlug(c, o.nombre!);
      const cat = await categoriaId(c, o.categoria);
      const { rows } = await c.query(
        `insert into servicios (categoria_id, nombre, descripcion, duracion_min, precio, visible, orden)
         values ($1,$2,$3,$4,$5,$6,(select coalesce(max(orden),0)+1 from servicios)) returning id`,
        [cat, o.nombre, o.descripcion, o.duracion, o.precio, o.visible ?? true]);
      return rows[0].id as number;
    });
    await auditar("servicio_creado", r.u.id, `#${id} ${o.nombre}`, ipDe(req.headers));
    return Response.json({ id }, { status: 201 });
  });
}
