"use client";
// Puntos laterales: muestran en qué sección estás y permiten saltar a otra. También activa el "encastre" del scroll solo en la home.
import { useEffect, useState } from "react";

export default function Puntos({ items }: { items: { id: string; t: string }[] }) {
  const [activo, setActivo] = useState(items[0]?.id);
  useEffect(() => {
    document.documentElement.classList.add("snap-home");
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActivo(e.target.id)), { rootMargin: "-45% 0px -45% 0px" });
    items.forEach((i) => { const el = document.getElementById(i.id); if (el) io.observe(el); });
    return () => { io.disconnect(); document.documentElement.classList.remove("snap-home"); };
  }, [items]);
  return (
    <nav aria-label="Secciones" className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3.5 lg:flex">
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`} aria-label={i.t} aria-current={activo === i.id} className="group relative flex items-center justify-end">
          <span className="pointer-events-none absolute right-6 whitespace-nowrap rounded-full bg-ink/85 px-3 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">{i.t}</span>
          <span className={`block rounded-full ring-1 ring-white/80 transition-all duration-300 ${activo === i.id ? "h-3.5 w-3.5 bg-[#12A5A0]" : "h-2.5 w-2.5 bg-white/40 group-hover:bg-white/80"}`} />
        </a>
      ))}
    </nav>
  );
}
