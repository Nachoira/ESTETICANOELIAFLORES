import type { Metadata } from "next";
import { query } from "@/lib/db";
import Reserva, { type ServicioOpcion } from "./Reserva";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reservá tu turno" };

export default async function TurnosPage() {
  let servicios: ServicioOpcion[] = [];
  let error = false;
  try {
    const r = await query<ServicioOpcion>(
      `select s.id, s.nombre, s.descripcion, s.duracion_min, c.nombre as categoria
       from servicios s left join categorias c on c.id = s.categoria_id
       where s.visible order by coalesce(c.orden, 999), s.orden, s.nombre`
    );
    servicios = r.rows;
  } catch {
    error = true;
  }

  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-3">
          <a href="/" aria-label="Volver al inicio"><img src="/logo-redondo.png" alt="Noelia Flores Centro de Estética" className="h-12 w-12 rounded-full" /></a>
          <a href="/" className="text-sm text-slate-600 hover:text-brand">Volver al inicio</a>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-5 py-8">
        {error ? (
          <p className="rounded-lg bg-red-50 p-4 text-red-800">No pudimos cargar los servicios. Probá de nuevo en unos minutos.</p>
        ) : (
          <Reserva servicios={servicios} />
        )}
      </div>
    </main>
  );
}
