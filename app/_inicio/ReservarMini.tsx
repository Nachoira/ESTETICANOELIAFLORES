"use client";
import { useState } from "react";
import ReservaSheet from "../turnos/ReservaSheet";
import type { ServicioOpcion } from "../turnos/tipos";

// Botón "Reservar" de las tarjetas: abre la ventana de reserva con el servicio ya elegido.
export default function ReservarMini({ servicio, className, children = "Reservar" }: { servicio: ServicioOpcion; className?: string; children?: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={className}>{children}</button>
      {abierto && <ReservaSheet servicio={servicio} onClose={() => setAbierto(false)} />}
    </>
  );
}
