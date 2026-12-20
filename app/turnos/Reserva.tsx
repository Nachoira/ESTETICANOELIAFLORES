"use client";
import Link from "next/link";
import { useState } from "react";
import { slugify } from "@/lib/slug";
import ReservaSheet from "./ReservaSheet";
import type { ServicioOpcion } from "./tipos";

export type { ServicioOpcion };

export default function Reserva({ servicios }: { servicios: ServicioOpcion[] }) {
  const [servicio, setServicio] = useState<ServicioOpcion | null>(null);
  const grupos = servicios.reduce<Record<string, ServicioOpcion[]>>((a, s) => {
    (a[s.categoria ?? "Servicios"] ??= []).push(s);
    return a;
  }, {});

  return (
    <>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-4xl font-semibold">Reservá tu turno</h1>
          <p className="mt-2 text-slate-600">Tocá el servicio que querés y elegí día y horario ahí mismo.</p>
        </div>
        {Object.entries(grupos).map(([cat, lista]) => (
          <section key={cat}>
            <p className="mb-2 text-sm font-medium text-slate-500">{cat}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {lista.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand hover:shadow-soft">
                  <Link href={`/servicios/${slugify(s.nombre)}`} className="min-w-0 flex-1" aria-label={`Ver detalle de ${s.nombre}`}>
                    <span className="block font-semibold">{s.nombre}</span>
                    <span className="mt-1 block text-sm text-slate-500">{s.duracion_min} min · <span className="text-brand">ver detalle</span></span>
                  </Link>
                  <button type="button" onClick={() => setServicio(s)} className="shrink-0 rounded-full bg-mint px-4 py-2 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white">Reservar</button>
                </div>
              ))}
            </div>
          </section>
        ))}
        {servicios.length === 0 && <p className="rounded-lg bg-slate-100 p-4 text-slate-700">Por ahora no hay servicios para reservar. Escribinos por WhatsApp.</p>}
      </div>
      {servicio && <ReservaSheet servicio={servicio} onClose={() => setServicio(null)} />}
    </>
  );
}
