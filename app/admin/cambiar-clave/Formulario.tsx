"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, Campo, inp } from "../ui";

export default function Formulario({ obligatorio, nombre }: { obligatorio: boolean; nombre: string }) {
  const r = useRouter();
  const [a, setA] = useState(""); const [n, setN] = useState(""); const [n2, setN2] = useState("");
  const [err, setErr] = useState(""); const [cargando, setCargando] = useState(false);
  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (n !== n2) { setErr("Las claves nuevas no coinciden."); return; }
    setErr(""); setCargando(true);
    const res = await fetch("/api/admin/clave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actual: a, nueva: n }) });
    const d = await res.json().catch(() => ({}));
    setCargando(false);
    if (!res.ok) { setErr(d.error ?? "No se pudo cambiar."); return; }
    r.push("/admin"); r.refresh();
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#03757D] via-[#0a8a92] to-[#7fd0c8] p-4">
      <form onSubmit={enviar} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-2xl">
        <h1 className="mb-1 text-center font-display text-3xl font-semibold text-ink">{obligatorio ? "Elegí tu clave" : "Cambiar clave"}</h1>
        <p className="mb-6 text-center text-sm text-slate-500">{obligatorio ? `Hola ${nombre.split(" ")[0]}! La clave que te dieron es temporal: elegí una propia para seguir.` : "Mínimo 10 caracteres, con letras y números."}</p>
        <div className="space-y-4">
          <Campo label={obligatorio ? "Clave temporal" : "Clave actual"}><input className={inp} type="password" value={a} onChange={(e) => setA(e.target.value)} autoComplete="current-password" required /></Campo>
          <Campo label="Clave nueva" hint="Mínimo 10 caracteres, con letras y números."><input className={inp} type="password" value={n} onChange={(e) => setN(e.target.value)} autoComplete="new-password" required /></Campo>
          <Campo label="Repetí la clave nueva"><input className={inp} type="password" value={n2} onChange={(e) => setN2(e.target.value)} autoComplete="new-password" required /></Campo>
          {err && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
          <Btn className="w-full" type="submit" disabled={cargando}>{cargando ? "Guardando…" : "Guardar clave"}</Btn>
        </div>
      </form>
    </div>
  );
}
