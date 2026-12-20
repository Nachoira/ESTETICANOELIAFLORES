"use client";
import { useState } from "react";
import { linkWhatsApp } from "@/lib/mensajes";
import { useReal, type Accion, type TurnoR } from "./real";
import { useAviso } from "./aviso";
import { Btn, Icon, Modal, inp, fechaCorta } from "./ui";

const CFG: Record<Accion, { titulo: string; boton: string; estado?: "aceptado" | "rechazado" | "cancelado"; aviso: string }> = {
  aceptado: { titulo: "Aceptar turno", boton: "Aceptar y abrir WhatsApp", estado: "aceptado", aviso: "Turno confirmado" },
  rechazado: { titulo: "Rechazar turno", boton: "Rechazar y abrir WhatsApp", estado: "rechazado", aviso: "Turno rechazado, el horario quedó libre" },
  cancelado: { titulo: "Cancelar turno", boton: "Cancelar y abrir WhatsApp", estado: "cancelado", aviso: "Turno cancelado, el horario quedó libre" },
  recordatorio: { titulo: "Enviar recordatorio", boton: "Abrir WhatsApp", aviso: "Recordatorio listo" },
};

// Muestra el mensaje armado (editable) y recién al confirmar cambia el estado en la base y abre WhatsApp.
export default function MensajeModal({ turno, accion, onClose }: { turno: TurnoR; accion: Accion; onClose: () => void }) {
  const real = useReal();
  const avisar = useAviso();
  const k = CFG[accion];
  const [txt, setTxt] = useState(real.mensaje(turno, accion));
  const [err, setErr] = useState("");
  const [enviando, setEnviando] = useState(false);
  return (
    <Modal titulo={k.titulo} onClose={onClose}>
      <div className="mb-4 rounded-xl bg-mint px-4 py-3 text-sm text-brand-dark">
        <b>{turno.nombre}</b> · {turno.servicio}<br />{fechaCorta(turno.fecha)} · {turno.hora} hs
      </div>
      <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Mensaje para {turno.nombre.split(" ")[0]} (podés editarlo)</label>
      <textarea className={`${inp} h-36 resize-none`} value={txt} onChange={(e) => setTxt(e.target.value)} />
      {err && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Btn v="ghost" onClick={onClose}>Volver</Btn>
        <Btn v="wsp" disabled={enviando} onClick={async () => {
          setEnviando(true); setErr("");
          // Primero se guarda el cambio; WhatsApp se abre solo si se pudo guardar.
          if (k.estado) { const e = await real.cambiar(turno.id, { estado: k.estado }); if (e) { setErr(e); setEnviando(false); return; } }
          window.open(linkWhatsApp(turno.telefono, txt), "_blank");
          avisar(k.aviso);
          onClose();
        }}><Icon n="wsp" className="h-4 w-4" />{enviando ? "Guardando…" : k.boton}</Btn>
      </div>
    </Modal>
  );
}
