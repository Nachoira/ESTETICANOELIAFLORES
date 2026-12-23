import { HttpError, entero, texto, textoOpc } from "@/lib/api";

export function camposResena(b: Record<string, unknown>, parcial: boolean) {
  const o: { nombre?: string; texto?: string; estrellas?: number; servicio?: string | null; visible?: boolean } = {};
  if (!parcial || "nombre" in b) o.nombre = texto(b.nombre, "El nombre", 2, 60);
  if (!parcial || "texto" in b) o.texto = texto(b.texto, "La reseña", 10, 500);
  if (!parcial || "estrellas" in b) o.estrellas = entero(b.estrellas ?? 5, "Las estrellas", 1, 5);
  if (!parcial || "servicio" in b) o.servicio = textoOpc(b.servicio, "El servicio", 80);
  if ("visible" in b) { if (typeof b.visible !== "boolean") throw new HttpError(400, "Dato inválido."); o.visible = b.visible; }
  return o;
}
