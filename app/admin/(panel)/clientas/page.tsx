"use client";
import { useState } from "react";
import { useAviso } from "../../aviso";
import { llamar, useDatos } from "../../datos";
import FichaClienta from "../../FichaClienta";
import { useReal } from "../../real";
import { Btn, Campo, Card, Icon, Modal, Titulo, fechaCorta, iniciales, inp, peso, telBonito } from "../../ui";

interface Fila { id: number; nombre: string; telefono: string; notas: string | null; visitas: number; ultima: string | null; saldo?: number }

function Nueva({ onClose, onHecho }: { onClose: () => void; onHecho: (id: number) => void }) {
  const avisar = useAviso();
  const [nombre, setNombre] = useState(""); const [tel, setTel] = useState(""); const [err, setErr] = useState(""); const [env, setEnv] = useState(false);
  async function crear() {
    setEnv(true); setErr("");
    const r = await llamar<{ id: number }>("/api/admin/clientas", "POST", { nombre, telefono: tel });
    setEnv(false);
    if (!r.ok) { setErr(r.error); return; }
    avisar("Clienta agregada"); onHecho(r.data.id);
  }
  return (
    <Modal titulo="Nueva clienta" onClose={onClose}>
      <div className="space-y-4">
        <Campo label="Nombre y apellido"><input className={inp} autoFocus value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} /></Campo>
        <Campo label="WhatsApp" hint="Con código de área, sin 0 ni 15. Ej: 3811234567"><input className={inp} inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} /></Campo>
        {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn disabled={nombre.trim().length < 2 || !tel.trim() || env} onClick={crear}>Agregar</Btn></div>
      </div>
    </Modal>
  );
}

export default function Clientas() {
  const { datos, error, recargar } = useDatos<{ clientas: Fila[] }>("/api/admin/clientas");
  const real = useReal();
  const [q, setQ] = useState(""); const [sel, setSel] = useState<number | null>(null); const [nueva, setNueva] = useState(false);
  const todas = datos?.clientas ?? [];
  const qn = q.toLowerCase().replace(/\s+/g, " ").trim(), qd = q.replace(/\D/g, "");
  const lista = todas.filter((c) => !qn || c.nombre.toLowerCase().includes(qn) || (qd.length >= 3 && c.telefono.includes(qd)));
  return (
    <>
      <Titulo t="Clientas" sub="Se guardan solas cuando piden un turno desde la web. También podés agregarlas a mano.">
        <Btn onClick={() => setNueva(true)}><Icon n="plus" className="h-4 w-4" />Nueva clienta</Btn>
      </Titulo>
      <div className="relative mb-4">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Icon n="search" className="h-4 w-4" /></span>
        <input className={`${inp} pl-10`} placeholder="Buscar por nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!datos && !error && <p className="py-10 text-center text-slate-500">Cargando…</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((c) => (
          <button key={c.id} onClick={() => setSel(c.id)} className="text-left">
            <Card className="flex items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-accent-light font-display text-lg font-semibold text-white">{iniciales(c.nombre)}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-ink">{c.nombre}</div>
                <div className="text-xs text-slate-500">{telBonito(c.telefono)} · {c.visitas} {c.visitas === 1 ? "visita" : "visitas"}{c.ultima ? ` · última ${fechaCorta(c.ultima)}` : ""}</div>
              </div>
              {c.saldo !== undefined && (c.saldo > 0
                ? <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700">Debe {peso(c.saldo)}</span>
                : <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">{c.saldo < 0 ? "A favor" : "Al día"}</span>)}
            </Card>
          </button>
        ))}
      </div>
      {datos && lista.length === 0 && <Card className="p-10 text-center text-slate-500">{todas.length ? "No encontramos clientas con ese dato." : "Todavía no hay clientas."}</Card>}
      {nueva && <Nueva onClose={() => setNueva(false)} onHecho={(id) => { setNueva(false); recargar(); real.refrescar(); setSel(id); }} />}
      {sel !== null && <FichaClienta id={sel} onClose={() => setSel(null)} onCambio={() => { recargar(); real.refrescar(); }} />}
    </>
  );
}
