import { HttpError, enteroOpc, esFecha, texto, textoOpc } from "@/lib/api";

export function camposPromo(b: Record<string, unknown>, parcial: boolean) {
  const o: { titulo?: string; descripcion?: string | null; precio?: number | null; servicioId?: number | null; desde?: string | null; hasta?: string | null; visible?: boolean } = {};
  if (!parcial || "titulo" in b) o.titulo = texto(b.titulo, "El título", 2, 80);
  if (!parcial || "descripcion" in b) o.descripcion = textoOpc(b.descripcion, "La descripción", 500);
  if (!parcial || "precio" in b) o.precio = enteroOpc(b.precio, "El precio", 1, 10_000_000);
  if (!parcial || "servicioId" in b) o.servicioId = enteroOpc(b.servicioId, "El servicio", 1, 2_000_000_000);
  for (const k of ["desde", "hasta"] as const) {
    if (!parcial || k in b) {
      const v = b[k];
      if (v === null || v === undefined || v === "") o[k] = null;
      else if (esFecha(v)) o[k] = v;
      else throw new HttpError(400, `La fecha "${k}" es inválida.`);
    }
  }
  if (o.desde && o.hasta && o.hasta < o.desde) throw new HttpError(400, "La promo no puede terminar antes de empezar.");
  if ("visible" in b) { if (typeof b.visible !== "boolean") throw new HttpError(400, "Dato inválido."); o.visible = b.visible; }
  return o;
}
