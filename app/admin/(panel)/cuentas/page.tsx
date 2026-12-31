"use client";
import { useState } from "react";
import { useDatos } from "../../datos";
import FichaClienta from "../../FichaClienta";
import PagoModal from "../../PagoModal";
import { Btn, Card, Icon, Stat, Titulo, iniciales, peso } from "../../ui";
import { linkWhatsApp } from "@/lib/mensajes";

interface Fila { id: number; nombre: string; telefono: string; cargos: number; pagos: number; saldo: number }
interface Resp { filas: Fila[]; cobradoMes: number; porCobrar: number; deudoras: number }

export default function Cuentas() {
  const { datos, error, recargar } = useDatos<Resp>("/api/admin/cuentas");
  const [f, setF] = useState<"todas" | "deben" | "aldia">("deben");
  const [pago, setPago] = useState<Fila | null>(null); const [ver, setVer] = useState<number | null>(null);
  const filas = datos?.filas ?? [];
  const lista = filas.filter((x) => f === "todas" || (f === "deben" ? x.saldo > 0 : x.saldo <= 0));
  return (
    <>
      <Titulo t="Cuentas corrientes" sub="Quién pagó, quién debe y cuánto. Al marcar un turno como realizado se carga el servicio; al confirmar el comprobante se registra la seña." />
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Cobrado este mes" valor={datos ? peso(datos.cobradoMes) : "—"} />
        <Stat label="Por cobrar" valor={datos ? peso(datos.porCobrar) : "—"} tono="rose" nota={datos ? `${datos.deudoras} clientas con saldo` : ""} />
        <Stat label="Clientas al día" valor={datos ? filas.length - datos.deudoras : "—"} />
      </div>
      <div className="mb-4 flex gap-2">
        {([["deben", "Deben"], ["aldia", "Al día"], ["todas", "Todas"]] as const).map(([k, t]) => (
          <button key={k} onClick={() => setF(k)} className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${f === k ? "bg-brand text-white shadow-soft" : "bg-white text-slate-600 ring-1 ring-black/5 hover:bg-mint"}`}>{t}</button>
        ))}
      </div>
      <Card className="divide-y divide-slate-100 overflow-hidden">
        {lista.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-mint/40">
            <button onClick={() => setVer(c.id)} className="flex min-w-[180px] flex-1 items-center gap-3 text-left">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand to-accent-light font-display font-semibold text-white">{iniciales(c.nombre)}</div>
              <div className="min-w-0">
                <div className="truncate font-semibold text-ink">{c.nombre}</div>
                <div className="text-xs text-slate-500">Servicios {peso(c.cargos)} · Pagado {peso(c.pagos)}</div>
              </div>
            </button>
            <div className={`text-right font-display text-2xl font-semibold ${c.saldo > 0 ? "text-rose-700" : "text-emerald-700"}`}>{c.saldo > 0 ? peso(c.saldo) : c.saldo < 0 ? `+${peso(-c.saldo)}` : "Al día"}</div>
            <div className="flex gap-2">
              {c.saldo > 0 && <a href={linkWhatsApp(c.telefono, `Hola ${c.nombre.split(" ")[0]}! Te escribo por el saldo pendiente de ${peso(c.saldo)}. Cuando puedas, te paso los datos para la transferencia.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#1fb957]"><Icon n="wsp" className="h-4 w-4" />Recordar</a>}
              <Btn small onClick={() => setPago(c)}>Registrar pago</Btn>
            </div>
          </div>
        ))}
        {datos && lista.length === 0 && <div className="p-10 text-center text-slate-500">{filas.length ? "Nada para mostrar acá." : "Todavía no hay movimientos. Aparecen cuando se realiza un turno o se registra un pago."}</div>}
        {!datos && !error && <div className="p-10 text-center text-slate-500">Cargando…</div>}
      </Card>
      {pago && <PagoModal clienta={pago} debe={Math.max(0, pago.saldo)} onClose={() => setPago(null)} onHecho={async () => { setPago(null); await recargar(); }} />}
      {ver !== null && <FichaClienta id={ver} onClose={() => setVer(null)} onCambio={recargar} />}
    </>
  );
}
