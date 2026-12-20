"use client";
// Llamadas a la API del panel: una sola consulta al abrir la pantalla y otra después de cada cambio (sin recargas automáticas).
import { useCallback, useEffect, useRef, useState } from "react";

export interface Resp<T> { ok: boolean; status: number; data: T; error: string }

export async function llamar<T = any>(url: string, method = "GET", body?: unknown): Promise<Resp<T>> {
  try {
    const r = await fetch(url, {
      method, cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (r.status === 401) { window.location.href = "/admin/login"; }
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data, error: r.ok ? "" : (data?.error ?? "No se pudo completar la acción.") };
  } catch {
    return { ok: false, status: 0, data: {} as T, error: "Sin conexión. Probá de nuevo." };
  }
}

export function useDatos<T>(url: string) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState("");
  const vivo = useRef(true);
  const recargar = useCallback(async () => {
    const r = await llamar<T>(url);
    if (!vivo.current) return;
    if (r.ok) { setDatos(r.data); setError(""); } else setError(r.error);
  }, [url]);
  useEffect(() => { vivo.current = true; recargar(); return () => { vivo.current = false; }; }, [recargar]);
  return { datos, error, recargar };
}
