"use client";
import { useEffect } from "react";
import type { Estado } from "./real";

export const peso = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");
export const fechaCorta = (f: string) =>
  new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(f + "T12:00:00Z")).replace(/\./g, "");
export const iniciales = (n: string) => n.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
export const telBonito = (t: string) => `+${t.slice(0, 2)} ${t.slice(2, 3)} ${t.slice(3, 6)} ${t.slice(6)}`;

const ICONS: Record<string, React.ReactNode> = {
  turnos: <><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01" /></>,
  agenda: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  clientas: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  cuentas: <><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4" /><path d="M4 6v12c0 1.1.9 2 2 2h14v-4" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" /></>,
  servicios: <><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 3v4M17 5h4" /></>,
  promos: <><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z" /><circle cx="7" cy="7" r="1" /></>,
  horarios: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  config: <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />,
  wsp: <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 1 1 21 11.5z" />,
  check: <path d="M20 6L9 17l-5-5" />,
  x: <path d="M18 6L6 18M6 6l12 12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  search: <><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" /></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  izq: <path d="M15 18l-6-6 6-6" />,
  der: <path d="M9 18l6-6-6-6" />,
  trash: <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />,
  salir: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  globo: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" /></>,
};
export function Icon({ n, className = "w-5 h-5" }: { n: string; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{ICONS[n]}</svg>;
}

export const ESTADO: Record<Estado, { t: string; c: string }> = {
  pendiente: { t: "Pendiente", c: "bg-amber-100 text-amber-800 ring-amber-200" },
  aceptado: { t: "Confirmado", c: "bg-emerald-100 text-emerald-800 ring-emerald-200" },
  rechazado: { t: "Rechazado", c: "bg-rose-100 text-rose-800 ring-rose-200" },
  cancelado: { t: "Cancelado", c: "bg-slate-100 text-slate-600 ring-slate-200" },
  realizado: { t: "Realizado", c: "bg-sky-100 text-sky-800 ring-sky-200" },
  ausente: { t: "No vino", c: "bg-orange-100 text-orange-800 ring-orange-200" },
};
export function Badge({ e }: { e: Estado }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${ESTADO[e].c}`}>{ESTADO[e].t}</span>;
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white shadow-[0_8px_30px_-14px_rgba(22,114,85,.28)] ring-1 ring-black/[.04] ${className}`}>{children}</div>;
}

type V = "primary" | "soft" | "ghost" | "danger" | "wsp";
const VAR: Record<V, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark hover:shadow-soft",
  soft: "bg-mint text-brand-dark hover:bg-accent-light/40",
  ghost: "bg-white text-ink ring-1 ring-black/10 hover:bg-slate-50",
  danger: "bg-rose-50 text-rose-700 hover:bg-rose-100",
  wsp: "bg-[#25D366] text-white hover:bg-[#1fb957] hover:shadow-lg",
};
export function Btn({ v = "primary", small, className = "", ...p }: { v?: V; small?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-medium transition-all active:scale-[.98] disabled:opacity-50 ${small ? "px-3 py-1.5 text-sm" : "px-4 py-2.5 text-sm"} ${VAR[v]} ${className}`} />;
}

export function Modal({ titulo, onClose, children, ancho = "max-w-lg" }: { titulo: string; onClose: () => void; children: React.ReactNode; ancho?: string }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6 ${ancho}`} style={{ animation: "fadeUp .25s ease-out" }}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-ink">{titulo}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Cerrar"><Icon n="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inp = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";
export function Campo({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-slate-300"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export function Titulo({ t, sub, children }: { t: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">{t}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ label, valor, nota, tono = "brand" }: { label: string; valor: string | number; nota?: string; tono?: "brand" | "amber" | "rose" }) {
  const c = tono === "amber" ? "from-amber-50" : tono === "rose" ? "from-rose-50" : "from-mint";
  return (
    <Card className={`bg-gradient-to-br ${c} to-white p-4`}>
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 font-display text-3xl font-semibold text-ink">{valor}</div>
      {nota && <div className="mt-0.5 text-xs text-slate-500">{nota}</div>}
    </Card>
  );
}
