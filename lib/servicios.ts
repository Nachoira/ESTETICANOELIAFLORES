import { HttpError, entero, enteroOpc, texto, textoOpc } from "@/lib/api";
import { slugify } from "@/lib/slug";

// Valida y normaliza los campos de un servicio (alta y edición comparten reglas).
export function camposServicio(b: Record<string, unknown>, parcial: boolean) {
  const o: { nombre?: string; categoria?: string | null; descripcion?: string | null; duracion?: number; precio?: number | null; visible?: boolean } = {};
  if (!parcial || "nombre" in b) o.nombre = texto(b.nombre, "El nombre", 2, 80);
  if (!parcial || "categoria" in b) o.categoria = textoOpc(b.categoria, "La categoría", 60);
  if (!parcial || "descripcion" in b) o.descripcion = textoOpc(typeof b.descripcion === "string" ? b.descripcion.replace(/\r/g, "") : b.descripcion, "La descripción", 1500);
  if (!parcial || "duracion" in b) o.duracion = entero(b.duracion, "La duración (minutos)", 5, 600);
  if (!parcial || "precio" in b) o.precio = enteroOpc(b.precio, "El precio", 1, 10_000_000);
  if ("visible" in b) { if (typeof b.visible !== "boolean") throw new HttpError(400, "Dato inválido."); o.visible = b.visible; }
  return o;
}

export async function categoriaId(c: { query: (t: string, p?: unknown[]) => Promise<{ rows: any[] }> }, nombre: string | null | undefined) {
  if (!nombre) return null;
  const { rows } = await c.query(
    `insert into categorias (nombre, orden) values ($1, (select coalesce(max(orden),0)+1 from categorias))
     on conflict (nombre) do update set nombre = excluded.nombre returning id`, [nombre]);
  return rows[0].id as number;
}

// La dirección de cada servicio (/servicios/<slug>) sale del nombre: no puede haber dos iguales.
export async function chequearSlug(c: { query: (t: string, p?: unknown[]) => Promise<{ rows: any[] }> }, nombre: string, exceptoId?: number) {
  const { rows } = await c.query("select id, nombre from servicios");
  const s = slugify(nombre);
  if (!s) throw new HttpError(400, "El nombre necesita letras o números.");
  if (rows.some((x) => x.id !== exceptoId && slugify(x.nombre) === s)) throw new HttpError(409, "Ya hay un servicio con un nombre muy parecido.");
}

