"use client";
import { useState } from "react";
import { useAviso } from "./aviso";
import { llamar } from "./datos";
import { Btn, Campo, Modal, inp, peso } from "./ui";

// Registra un pago o un cargo manual en la cuenta de una clienta.
export default function PagoModal({ clienta, tipo = "pago", debe, onClose, onHecho }: {
  clienta: { id: number; nombre: string }; tipo?: "pago" | "cargo"; debe: number; onClose: () => void; onHecho: () => void | Promise<void>;
}) {
  const avisar = useAviso();
  const [monto, setMonto] = useState(tipo === "pago" && debe ? String(Math.round(debe)) : "");
  const [metodo, setMetodo] = useState("transferencia");
  const [concepto, setConcepto] = useState("");
  const [enviando, setEnviando] = useState(false); const [err, setErr] = useState("");
  const n = Number(monto);
  async function guardar() {
    setEnviando(true); setErr("");
    const r = await llamar("/api/admin/movimientos", "POST", { clientaId: clienta.id, tipo, monto: n, metodo, concepto });
    setEnviando(false);
    if (!r.ok) { setErr(r.error); return; }
    avisar(tipo === "pago" ? "Pago registrado" : "Cargo agregado");
    await onHecho();
  }
  return (
    <Modal titulo={`${tipo === "pago" ? "Pago" : "Cargo"} de ${clienta.nombre.split(" ")[0]}`} onClose={onClose}>
      <div className="space-y-4">
        <Campo label="Monto" hint={tipo === "pago" ? (debe ? `Debe ${peso(debe)}` : "Sin deuda: queda como saldo a favor") : "Se suma a lo que debe"}>
          <input className={inp} inputMode="numeric" autoFocus value={monto} onChange={(e) => setMonto(e.target.value.replace(/\D/g, "").slice(0, 8))} />
        </Campo>
        {tipo === "pago" && <Campo label="Medio"><select className={inp} value={metodo} onChange={(e) => setMetodo(e.target.value)}><option value="transferencia">Transferencia</option><option value="efectivo">Efectivo</option><option value="otro">Otro</option></select></Campo>}
        <Campo label="Concepto (opcional)"><input className={inp} value={concepto} maxLength={120} onChange={(e) => setConcepto(e.target.value)} placeholder={tipo === "pago" ? "Saldo, seña, etc." : "Producto, sesión extra, etc."} /></Campo>
        {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn disabled={!n || enviando} onClick={guardar}>{enviando ? "Guardando…" : tipo === "pago" ? "Guardar pago" : "Agregar cargo"}</Btn></div>
      </div>
    </Modal>
  );
}
