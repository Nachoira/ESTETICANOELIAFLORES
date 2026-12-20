"use client";
// Datos REALES del panel (turnos, agenda): vienen de la base a través de /api/admin/turnos.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { armarMensaje, fechaLarga } from "@/lib/mensajes";

export type Estado = "pendiente" | "aceptado" | "rechazado" | "cancelado" | "realizado" | "ausente";
export interface TurnoR {
  id: number; clientaId: number; nombre: string; telefono: string; notas: string | null;
  servicioId: number; servicio: string; duracion: number; precio: number;
  estado: Estado; origen: "web" | "panel"; comprobante: boolean; fecha: string; hora: string; fin: string;
}
export interface Datos {
  hoy: string; turnos: TurnoR[]; clientas: { id: number; nombre: string; telefono: string }[];
  servicios: { id: number; nombre: string; duracion: number; precio: number }[];
  plantillas: Record<string, string>;
  horarios: { dia: number; desde: string; hasta: string }[];
  bloqueos: { id: number; desde: string; hasta: string; motivo: string }[];
  porCobrar: number | null;
}
export type Accion = "aceptado" | "rechazado" | "cancelado" | "recordatorio";

interface Real {
  datos: Datos | null; error: string; cargando: boolean; pendientes: number;
  refrescar: () => Promise<void>;
  cambiar: (id: number, body: { estado?: Estado; comprobante?: boolean }) => Promise<string | null>;
  crear: (body: object) => Promise<string | null>;
  mensaje: (t: TurnoR, tipo: Accion) => string;
}
const Ctx = createContext<Real | null>(null);
export const useReal = () => { const c = useContext(Ctx); if (!c) throw new Error("fuera del provider"); return c; };

export function RealProvider({ children }: { children: React.ReactNode }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const vivo = useRef(true);
  const enCurso = useRef<Promise<void> | null>(null);
  const ultima = useRef(0);
  const fallos = useRef(0);

  // Una sola consulta a la vez: si ya hay una en camino, se reutiliza.
  const refrescar = useCallback((): Promise<void> => {
    if (enCurso.current) return enCurso.current;
    enCurso.current = (async () => {
      try {
        const r = await fetch("/api/admin/turnos", { cache: "no-store" });
        if (r.status === 401) { window.location.href = "/admin/login"; return; }
        if (!r.ok) throw new Error();
        const d = (await r.json()) as Datos;
        fallos.current = 0;
        if (vivo.current) { setDatos(d); setError(""); }
      } catch {
        fallos.current += 1;
        if (vivo.current) setError("No se pudieron cargar los turnos. Se reintenta solo.");
      } finally {
        ultima.current = Date.now();
        enCurso.current = null;
        if (vivo.current) setCargando(false);
      }
    })();
    return enCurso.current;
  }, []);

  // Actualización automática liviana: cada 3 min y solo con la pestaña a la vista.
  // Si hay errores, espera cada vez más (hasta 15 min) para no castigar la base ni el servidor.
  // Al volver a la pestaña solo consulta si pasaron más de 2 min desde la última.
  useEffect(() => {
    vivo.current = true;
    refrescar();
    let t: ReturnType<typeof setTimeout>;
    const espera = () => Math.min(180000 * 2 ** fallos.current, 900000);
    const ciclo = () => {
      t = setTimeout(async () => {
        if (document.visibilityState === "visible") await refrescar();
        ciclo();
      }, espera());
    };
    ciclo();
    const v = () => { if (document.visibilityState === "visible" && Date.now() - ultima.current > 120000) refrescar(); };
    document.addEventListener("visibilitychange", v);
    return () => { vivo.current = false; clearTimeout(t); document.removeEventListener("visibilitychange", v); };
  }, [refrescar]);

  const enviar = useCallback(async (url: string, method: string, body: object): Promise<string | null> => {
    try {
      const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      await refrescar();
      return r.ok ? null : (d.error ?? "No se pudo guardar.");
    } catch { return "Sin conexión. Probá de nuevo."; }
  }, [refrescar]);

  const value = useMemo<Real>(() => ({
    datos, error, cargando, refrescar,
    pendientes: datos?.turnos.filter((t) => t.estado === "pendiente").length ?? 0,
    cambiar: (id, body) => enviar(`/api/admin/turnos/${id}`, "PATCH", body),
    crear: (body) => enviar("/api/admin/turnos", "POST", body),
    mensaje: (t, tipo) => armarMensaje(datos?.plantillas[tipo] ?? "", {
      nombre: t.nombre.split(" ")[0], servicio: t.servicio, fecha: fechaLarga(t.fecha), hora: t.hora,
    }),
  }), [datos, error, cargando, refrescar, enviar]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
