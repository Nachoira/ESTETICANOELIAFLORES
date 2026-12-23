import type { DatosHome } from "@/lib/home";

// Secciones de la home (para el menú y los puntos laterales). Las que no tienen contenido no aparecen.
export function seccionesHome(d: DatosHome) {
  const n = d.negocio;
  return [
    { id: "inicio", t: "Inicio" }, { id: "servicios", t: "Servicios" },
    ...(d.promos.length ? [{ id: "promos", t: "Promociones" }] : []),
    { id: "noelia", t: "Noelia" }, { id: "nosotros", t: "Nosotros" },
    ...(d.resenas.length ? [{ id: "resenas", t: "Reseñas" }] : []),
    { id: "reservar", t: "Reservar" },
    ...(n.direccion || n.mapa ? [{ id: "ubicacion", t: "Ubicación" }] : []),
    { id: "contacto", t: "Contacto" },
  ];
}
