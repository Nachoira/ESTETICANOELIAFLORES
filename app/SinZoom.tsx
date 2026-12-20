"use client";
import { useEffect } from "react";

// Anula el zoom: pellizco (iOS ignora user-scalable) y Ctrl+rueda / Ctrl +/-.
export default function SinZoom() {
  useEffect(() => {
    const parar = (e: Event) => e.preventDefault();
    const toque = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
    const rueda = (e: WheelEvent) => { if (e.ctrlKey) e.preventDefault(); };
    const tecla = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && ["+", "-", "=", "0"].includes(e.key)) e.preventDefault(); };
    const o = { passive: false } as const;
    for (const g of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(g, parar, o);
    document.addEventListener("touchstart", toque, o);
    document.addEventListener("touchmove", toque, o);
    window.addEventListener("wheel", rueda, o);
    window.addEventListener("keydown", tecla);
    return () => {
      for (const g of ["gesturestart", "gesturechange", "gestureend"]) document.removeEventListener(g, parar);
      document.removeEventListener("touchstart", toque); document.removeEventListener("touchmove", toque);
      window.removeEventListener("wheel", rueda); window.removeEventListener("keydown", tecla);
    };
  }, []);
  return null;
}
