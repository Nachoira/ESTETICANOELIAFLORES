import { tx } from "@/lib/db";
import { auditar, exigir, ipDe } from "@/lib/auth";
import { HttpError, idDe, leer, proteger } from "@/lib/api";
import { camposServicio, categoriaId, chequearSlug } from "@/lib/servicios";

export const dynamic = "force-dynamic";
const ROLES = ["superadmin", "admin"] as const;

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    const b = await leer(req);
    await tx(async (c) => {
      const act = await c.query("select categoria_id from servicios where id = $1 for update", [id]);
      if (!act.rows[0]) throw new HttpError(404, "No existe ese servicio.");

      // Subir o bajar dentro de su categoría.
      if (b.mover === "arriba" || b.mover === "abajo") {
        const { rows } = await c.query("select id from servicios where categoria_id is not distinct from $1 order by orden, id", [act.rows[0].categoria_id]);
        const ids: number[] = rows.map((x) => x.id);
        const i = ids.indexOf(id), j = b.mover === "arriba" ? i - 1 : i + 1;
        if (j >= 0 && j < ids.length) {
          [ids[i], ids[j]] = [ids[j], ids[i]];
          for (let k = 0; k < ids.length; k++) await c.query("update servicios set orden = $2 where id = $1", [ids[k], k + 1]);
        }
        return;
      }

      const o = camposServicio(b, true);
      if (o.nombre) await chequearSlug(c, o.nombre, id);
      const sets: string[] = [], vals: unknown[] = [id];
      const add = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
      if (o.nombre !== undefined) add("nombre", o.nombre);
      if (o.descripcion !== undefined) add("descripcion", o.descripcion);
      if (o.duracion !== undefined) add("duracion_min", o.duracion);
      if (o.precio !== undefined) add("precio", o.precio);
      if (o.visible !== undefined) add("visible", o.visible);
      if (o.categoria !== undefined) add("categoria_id", await categoriaId(c, o.categoria));
      if (sets.length) await c.query(`update servicios set ${sets.join(", ")} where id = $1`, vals);
    });
    await auditar("servicio_editado", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}

// Solo se puede borrar un servicio que nunca tuvo turnos; si ya tuvo, conviene ocultarlo.
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const r = await exigir(req, [...ROLES], { mutacion: true });
  if ("error" in r) return r.error;
  return proteger(async () => {
    const id = idDe(params.id);
    await tx(async (c) => {
      const t = await c.query("select count(*)::int as n from turnos where servicio_id = $1", [id]);
      if (t.rows[0].n > 0) throw new HttpError(409, "Ese servicio ya tiene turnos registrados. Ocultalo en vez de borrarlo.");
      const d = await c.query("delete from servicios where id = $1 returning nombre", [id]);
      if (!d.rows[0]) throw new HttpError(404, "No existe ese servicio.");
    });
    await auditar("servicio_borrado", r.u.id, `#${id}`, ipDe(req.headers));
    return Response.json({ ok: true });
  });
}
