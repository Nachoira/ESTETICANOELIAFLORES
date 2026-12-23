"use client";
// Fila de tarjetas que se desliza con el dedo (celular) o con flechas (escritorio).
import { useRef } from "react";
import { IcoDer, IcoIzq } from "./iconos";

export default function Carrusel({ children, claro = false }: { children: React.ReactNode; claro?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const mover = (d: 1 | -1) => ref.current?.scrollBy({ left: d * Math.max(320, (ref.current?.clientWidth ?? 600) * 0.7), behavior: "smooth" });
  const b = `grid h-12 w-12 place-items-center rounded-full border transition-all ${claro ? "border-white/40 text-white hover:bg-white hover:text-brand-dark" : "border-brand/30 text-brand hover:bg-brand hover:text-white"}`;
  return (
    <div>
      <div className="mb-5 hidden justify-end gap-3 px-8 md:flex">
        <button onClick={() => mover(-1)} aria-label="Anterior" className={b}><IcoIzq className="h-5 w-5" /></button>
        <button onClick={() => mover(1)} aria-label="Siguiente" className={b}><IcoDer className="h-5 w-5" /></button>
      </div>
      <div ref={ref} className="sin-barra flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-4 md:gap-6 md:px-8 [&>*]:snap-start">{children}</div>
    </div>
  );
}
