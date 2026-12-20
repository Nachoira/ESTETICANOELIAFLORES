// Convierte el nombre de un servicio en una dirección web: "Diseño de cejas" → "diseno-de-cejas".
export function slugify(nombre: string): string {
  return nombre
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
