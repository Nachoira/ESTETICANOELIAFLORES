"use client";
// Ficha de una clienta: datos editables, turnos y cuenta corriente. La usan Clientas y Cuentas.
import { useEffect, useState } from "react";
import { useAviso } from "./aviso";
import { llamar, useDatos } from "./datos";
import PagoModal from "./PagoModal";
import { Badge, Btn, Campo, Icon, Modal, fechaCorta, inp, peso, telBonito } from "./ui";
import { linkWhatsApp } from "@/lib/mensajes";
import type { Estado } from "./real";

interface Ficha {
  clienta: { id: number; nombre: string; telefono: string; notas: string | null };
  turnos: { id: number; servicio: string; estado: Estado; precio: number | null; fecha: string; hora: string }[];
  movimientos: { id: number; tipo: "cargo" | "pago"; concepto: string | null; metodo: string | null; monto: number; fecha: string }[] | null;
  saldo: number | null;
}

export default function FichaClienta({ id, onClose, onCambio }: { id: number; onClose: () => void; onCambio: () => void }) {
  const avisar = useAviso();
  const { datos, error, recargar } = useDatos<Ficha>(`/api/admin/clientas/${id}`);
  const [pago, setPago] = useState<null | "pago" | "cargo">(null);
  const [nombre, setNombre] = useState(""); const [tel, setTel] = useState(""); const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { if (datos) { setNombre(datos.clienta.nombre); setTel(datos.clienta.telefono); setNotas(datos.clienta.notas ?? ""); } }, [datos]);

  if (!datos) return <Modal titulo="Clienta" onClose={onClose}><p className="py-8 text-center text-slate-500">{error || "Cargando…"}</p></Modal>;
  const c = datos.clienta;
  const sucio = nombre !== c.nombre || notas !== (c.notas ?? "") || tel.replace(/\D/g, "") !== c.telefono.replace(/\D/g, "");
  const conCuenta = datos.movimientos !== null;
  const saldo = datos.saldo ?? 0;

  async function guardar() {
    setGuardando(true); setErr("");
    const r = await llamar(`/api/admin/clientas/${id}`, "PATCH", { nombre, telefono: tel, notas });
    setGuardando(false);
    if (!r.ok) { setErr(r.error); return; }
    avisar("Datos guardados"); await recargar(); onCambio();
  }
  async function anular(movId: number) {
    if (!confirm("¿Anular este movimiento? Se borra de la cuenta de la clienta.")) return;
    const r = await llamar(`/api/admin/movimientos/${movId}`, "DELETE");
    if (!r.ok) { avisar(r.error); return; }
    avisar("Movimiento anulado"); await recargar(); onCambio();
  }
  async function borrar() {
    if (!confirm(`¿Borrar a ${c.nombre}? Solo se puede si nunca tuvo turnos ni movimientos.`)) return;
    const r = await llamar(`/api/admin/clientas/${id}`, "DELETE");
    if (!r.ok) { avisar(r.error); return; }
    avisar("Clienta borrada"); onCambio(); onClose();
  }

  return (
    <Modal titulo={c.nombre} onClose={onClose} ancho="max-w-2xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo label="Nombre"><input className={inp} value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} /></Campo>
        <Campo label="WhatsApp" hint="Con código de área, sin 0 ni 15"><input className={inp} inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} /></Campo>
      </div>
      <div className="mt-3"><Campo label="Notas internas"><textarea className={`${inp} h-20 resize-none`} value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={1000} placeholder="Alergias, preferencias…" /></Campo></div>
      {err && <p role="alert" className="mt-2 text-sm text-rose-700">{err}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Btn disabled={!sucio || guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar cambios"}</Btn>
        <a href={linkWhatsApp(c.telefono, `Hola ${c.nombre.split(" ")[0]}! `)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1fb957]"><Icon n="wsp" className="h-4 w-4" />WhatsApp</a>
        <span className="text-sm text-slate-500">{telBonito(c.telefono)}</span>
      </div>

      {conCuenta && (
        <>
          <div className={`my-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 ${saldo > 0 ? "bg-rose-50" : "bg-emerald-50"}`}>
            <div>
              <div className="text-xs font-medium uppercase text-slate-500">Saldo</div>
              <div className={`font-display text-3xl font-semibold ${saldo > 0 ? "text-rose-700" : "text-emerald-700"}`}>{saldo > 0 ? `Debe ${peso(saldo)}` : saldo < 0 ? `A favor ${peso(-saldo)}` : "Al día"}</div>
            </div>
            <div className="flex gap-2"><Btn v="ghost" small onClick={() => setPago("cargo")}>Sumar cargo</Btn><Btn onClick={() => setPago("pago")}>Registrar pago</Btn></div>
          </div>
        </>
      )}

      <h3 className="mb-2 mt-5 font-semibold text-ink">Turnos</h3>
      <ul className="space-y-1.5 text-sm">
        {datos.turnos.map((t) => <li key={t.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2"><span>{fechaCorta(t.fecha)} · {t.hora} · {t.servicio}</span><Badge e={t.estado} /></li>)}
        {datos.turnos.length === 0 && <li className="text-slate-400">Sin turnos todavía.</li>}
      </ul>

      {conCuenta && (
        <>
          <h3 className="mb-2 mt-5 font-semibold text-ink">Cuenta corriente</h3>
          <ul className="space-y-1.5 text-sm">
            {datos.movimientos!.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                <span className="min-w-0 flex-1 truncate">{fechaCorta(m.fecha)} · {m.concepto}{m.metodo ? ` (${m.metodo})` : ""}</span>
                <b className={m.tipo === "pago" ? "text-emerald-700" : "text-rose-700"}>{m.tipo === "pago" ? "+" : "−"}{peso(m.monto)}</b>
                <button onClick={() => anular(m.id)} className="text-slate-300 hover:text-rose-600" aria-label="Anular movimiento"><Icon n="trash" className="h-4 w-4" /></button>
              </li>
            ))}
            {datos.movimientos!.length === 0 && <li className="text-slate-400">Sin movimientos.</li>}
          </ul>
        </>
      )}
      {datos.turnos.length === 0 && (!conCuenta || datos.movimientos!.length === 0) && (
        <button onClick={borrar} className="mt-6 text-xs text-slate-400 hover:text-rose-600">Borrar esta clienta (cargada por error)</button>
      )}
      {pago && <PagoModal clienta={{ id, nombre: c.nombre }} tipo={pago} debe={Math.max(0, saldo)} onClose={() => setPago(null)} onHecho={async () => { setPago(null); await recargar(); onCambio(); }} />}
    </Modal>
  );
}
