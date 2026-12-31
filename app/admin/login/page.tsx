"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, Campo, inp } from "../ui";

export default function Login() {
  const r = useRouter();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErr(""); setCargando(true);
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: u, password: p }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(d.error ?? "No se pudo ingresar."); setP(""); return; }
      r.push(d.debeCambiarClave ? "/admin/cambiar-clave" : "/admin");
      r.refresh();
    } catch { setErr("No hay conexión. Probá de nuevo."); } finally { setCargando(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand via-accent to-accent-light p-4">
      <form onSubmit={enviar} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl" style={{ animation: "fadeUp .5s ease-out" }}>
        <img src="/logo-redondo.png" alt="Noelia Flores" className="mx-auto mb-5 h-20 w-20 rounded-full shadow-md" />
        <h1 className="mb-1 text-center font-display text-3xl font-semibold text-ink">Panel de gestión</h1>
        <p className="mb-6 text-center text-sm text-slate-500">Ingresá para ver tus turnos</p>
        <div className="space-y-4">
          <Campo label="Usuario"><input className={inp} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" required /></Campo>
          <Campo label="Contraseña"><input className={inp} type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" required /></Campo>
          {err && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
          <Btn className="w-full" type="submit" disabled={cargando}>{cargando ? "Ingresando…" : "Ingresar"}</Btn>
        </div>
      </form>
    </div>
  );
}
