"use client";
// Menú superior: transparente sobre la portada, sólido al bajar. En celular abre un menú a pantalla completa.
import { useEffect, useState } from "react";
import { IcoCerrar, IcoMenu } from "./iconos";

export default function Header({ items, nombre, base = "" }: { items: { id: string; t: string }[]; nombre: string; base?: string }) {
  const [abajo, setAbajo] = useState(false);
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const f = () => setAbajo(window.scrollY > 40);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => {
    if (!abierto) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev === "hidden" ? "" : prev; window.removeEventListener("keydown", esc); };
  }, [abierto]);

  const claro = abajo && !abierto;
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-40 transition-all duration-500 ${claro ? "bg-white/90 shadow-[0_8px_30px_-18px_rgba(2,91,97,.5)] backdrop-blur-md" : "bg-transparent"}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-8">
          <a href={base ? "/" : "#inicio"} aria-label={nombre} onClick={() => setAbierto(false)}>
            <img src="/logo.png" alt={nombre} className={`h-11 w-auto transition-all duration-500 md:h-14 ${claro ? "" : "brightness-0 invert"}`} />
          </a>
          <nav className={`hidden items-center gap-7 whitespace-nowrap text-[13px] font-medium uppercase tracking-[0.16em] xl:flex ${claro ? "text-ink" : "text-white"}`} aria-label="Principal">
            {items.map((i) => <a key={i.id} href={`${base}#${i.id}`} className="relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100">{i.t}</a>)}
          </nav>
          <div className="flex items-center gap-3">
            <a href="/turnos" className={`hidden whitespace-nowrap rounded-full px-6 py-2.5 text-[13px] font-semibold uppercase tracking-[0.16em] transition-all duration-300 sm:inline-block ${claro ? "bg-brand text-white hover:bg-brand-dark" : "bg-white text-brand-dark hover:bg-mint"}`}>Reservar turno</a>
            <button onClick={() => setAbierto(true)} aria-label="Abrir menú" className={`grid h-11 w-11 place-items-center rounded-full xl:hidden ${claro ? "text-ink" : "text-white"}`}><IcoMenu className="h-7 w-7" /></button>
          </div>
        </div>
      </header>
      {abierto && (
        <div role="dialog" aria-modal="true" aria-label="Menú" className="fixed inset-0 z-50 flex flex-col bg-[#012f33] px-7 pb-10 pt-4 text-white" style={{ animation: "fadeUp .25s ease-out" }}>
          <div className="flex items-center justify-between">
            <img src="/logo.png" alt="" className="h-11 w-auto brightness-0 invert" />
            <button onClick={() => setAbierto(false)} aria-label="Cerrar menú" className="grid h-11 w-11 place-items-center rounded-full"><IcoCerrar className="h-7 w-7" /></button>
          </div>
          <nav className="mt-10 flex flex-1 flex-col justify-center gap-2" aria-label="Móvil">
            {items.map((i) => <a key={i.id} href={`${base}#${i.id}`} onClick={() => setAbierto(false)} className="border-b border-white/10 py-4 font-display text-4xl font-medium">{i.t}</a>)}
          </nav>
          <a href="/turnos" className="mt-6 rounded-full bg-[#12A5A0] py-4 text-center text-sm font-semibold uppercase tracking-[0.18em]">Reservar turno</a>
        </div>
      )}
    </>
  );
}
