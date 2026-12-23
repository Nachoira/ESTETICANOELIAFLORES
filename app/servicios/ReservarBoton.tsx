"use client";
import { useState } from "react";
import ReservaSheet from "../turnos/ReservaSheet";
import type { ServicioOpcion } from "../turnos/tipos";

// Botón "Reservar turno" de la página de un servicio: abre la ventana de reserva con ese servicio ya elegido.
export default function ReservarBoton({ servicio, barraFija = false, className }: { servicio: ServicioOpcion; barraFija?: boolean; className?: string }) {
  const [abierto, setAbierto] = useState(false);
  const boton = (
    <button type="button" onClick={() => setAbierto(true)}
      className={className ?? "w-full rounded-xl bg-brand px-6 py-4 text-base font-semibold text-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lift active:scale-[.99] sm:w-auto sm:min-w-[260px]"}>
      Reservar turno
    </button>
  );
  return (
    <>
      {barraFija ? (
        // En el celular queda siempre a la vista, aunque se baje a leer.
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">{boton}</div>
      ) : boton}
      {abierto && <ReservaSheet servicio={servicio} onClose={() => setAbierto(false)} />}
    </>
  );
}
