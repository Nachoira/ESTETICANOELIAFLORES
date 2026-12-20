"use client";
import { useMemo, useState } from "react";
import { linkWhatsApp } from "@/lib/mensajes";
import MensajeModal from "../Mensaje";
import { useReal, type Accion, type TurnoR } from "../real";
import { useAviso } from "../aviso";
import { Badge, Btn, Campo, Card, Icon, Modal, Stat, Titulo, fechaCorta, inp, peso } from "../ui";

type Filtro = "pendientes" | "hoy" | "proximos" | "historial";

function sumar(f: string, n: number) {
  const d = new Date(f + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

function NuevoTurno({ onClose }: { onClose: () => void }) {
  const real = useReal(); const avisar = useAviso();
  const d = real.datos!;
  const [cid, setCid] = useState<number>(d.clientas[0]?.id ?? 0);
  const [nombre, setNombre] = useState(""); const [tel, setTel] = useState("");
  const [sid, setSid] = useState(d.servicios[0]?.id ?? 0);
  const [fecha, setFecha] = useState(d.hoy); const [hora, setHora] = useState("10:00");
  const [err, setErr] = useState(""); const [guardando, setGuardando] = useState(false);
  const nueva = cid === 0;
  const ok = sid && fecha && hora && (!nueva || (nombre.trim() && tel.replace(/\D/g, "").length >= 10));
  return (
    <Modal titulo="Nuevo turno" onClose={onClose}>
      <div className="space-y-4">
        <Campo label="Clienta">
          <select className={inp} value={cid} onChange={(e) => setCid(Number(e.target.value))}>
            {d.clientas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            <option value={0}>+ Clienta nueva</option>
          </select>
        </Campo>
        {nueva && <div className="grid gap-3 sm:grid-cols-2">
          <Campo label="Nombre"><input className={inp} value={nombre} onChange={(e) => setNombre(e.target.value)} /></Campo>
          <Campo label="WhatsApp" hint="Con código de área, sin 0 ni 15. Ej: 3811234567"><input className={inp} value={tel} onChange={(e) => setTel(e.target.value)} inputMode="numeric" /></Campo>
        </div>}
        <Campo label="Servicio">
          <select className={inp} value={sid} onChange={(e) => setSid(Number(e.target.value))}>
            {d.servicios.map((x) => <option key={x.id} value={x.id}>{x.nombre} · {x.duracion} min</option>)}
          </select>
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Día"><input type="date" className={inp} value={fecha} min={d.hoy} onChange={(e) => setFecha(e.target.value)} /></Campo>
          <Campo label="Hora"><input type="time" className={inp} value={hora} onChange={(e) => setHora(e.target.value)} step={900} /></Campo>
        </div>
        {err && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Btn v="ghost" onClick={onClose}>Cancelar</Btn>
          <Btn disabled={!ok || guardando} onClick={async () => {
            setGuardando(true); setErr("");
            const e = await real.crear(nueva ? { servicioId: sid, fecha, hora, nueva: { nombre, telefono: tel } } : { servicioId: sid, fecha, hora, clientaId: cid });
            setGuardando(false);
            if (e) { setErr(e); return; }
            avisar("Turno cargado"); onClose();
          }}>{guardando ? "Guardando…" : "Guardar turno"}</Btn>
        </div>
      </div>
    </Modal>
  );
}

function Fila({ t, hoy, onAccion }: { t: TurnoR; hoy: string; onAccion: (t: TurnoR, a: Accion) => void }) {
  const real = useReal(); const avisar = useAviso();
  const [dia, num] = fechaCorta(t.fecha).split(" ");
  const puedeCerrar = t.fecha <= hoy;
  const cerrar = async (estado: "realizado" | "ausente") => {
    const e = await real.cambiar(t.id, { estado });
    avisar(e ?? (estado === "realizado" ? "Marcado como realizado y cargado en su cuenta" : "Marcado como ausente"));
  };
  return (
    <Card className="p-4 transition-all hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex gap-4">
        <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-mint text-brand-dark">
          <span className="text-[11px] font-medium uppercase">{dia}</span>
          <span className="font-display text-2xl font-semibold leading-none">{num}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">{t.nombre}</span>
            <Badge e={t.estado} />
            {t.origen === "panel" && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">cargado a mano</span>}
          </div>
          <div className="mt-0.5 text-sm text-slate-600">{t.servicio} · {t.hora} a {t.fin} hs · {t.precio > 0 ? peso(t.precio) : "sin precio cargado"}</div>
          {t.notas && <div className="mt-1 text-xs text-amber-700">Nota: {t.notas}</div>}
          {t.estado === "pendiente" && (
            <button onClick={async () => { const e = await real.cambiar(t.id, { comprobante: !t.comprobante }); if (e) avisar(e); }} className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 transition ${t.comprobante ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-white text-slate-500 ring-slate-200 hover:bg-slate-50"}`}>
              <Icon n="check" className="h-3.5 w-3.5" />{t.comprobante ? "Comprobante recibido" : "Marcar comprobante recibido"}
            </button>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {t.estado === "pendiente" && <>
              <Btn small onClick={() => onAccion(t, "aceptado")}><Icon n="check" className="h-4 w-4" />Aceptar</Btn>
              <Btn small v="danger" onClick={() => onAccion(t, "rechazado")}><Icon n="x" className="h-4 w-4" />Rechazar</Btn>
            </>}
            {t.estado === "aceptado" && <>
              <Btn small v="wsp" onClick={() => onAccion(t, "recordatorio")}><Icon n="wsp" className="h-4 w-4" />Recordatorio</Btn>
              {puedeCerrar && <>
                <Btn small v="soft" onClick={() => cerrar("realizado")}>Realizado</Btn>
                <Btn small v="ghost" onClick={() => cerrar("ausente")}>No vino</Btn>
              </>}
              <Btn small v="danger" onClick={() => onAccion(t, "cancelado")}>Cancelar</Btn>
            </>}
            <a href={linkWhatsApp(t.telefono, "")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-black/10 hover:bg-slate-50"><Icon n="wsp" className="h-4 w-4" />Chat</a>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Turnos() {
  const real = useReal();
  const d = real.datos;
  const [filtro, setFiltro] = useState<Filtro>("pendientes");
  const [accion, setAccion] = useState<{ t: TurnoR; a: Accion } | null>(null);
  const [nuevo, setNuevo] = useState(false);

  const stats = useMemo(() => {
    if (!d) return { pend: 0, hoy: 0, sem: 0 };
    return {
      pend: d.turnos.filter((t) => t.estado === "pendiente").length,
      hoy: d.turnos.filter((t) => t.fecha === d.hoy && (t.estado === "aceptado" || t.estado === "pendiente")).length,
      sem: d.turnos.filter((t) => t.fecha >= d.hoy && t.fecha <= sumar(d.hoy, 7) && t.estado === "aceptado").length,
    };
  }, [d]);

  const lista = useMemo(() => {
    if (!d) return [];
    const ord = (a: TurnoR, b: TurnoR) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
    if (filtro === "pendientes") return d.turnos.filter((t) => t.estado === "pendiente").sort(ord);
    if (filtro === "hoy") return d.turnos.filter((t) => t.fecha === d.hoy && t.estado !== "rechazado" && t.estado !== "cancelado").sort(ord);
    if (filtro === "proximos") return d.turnos.filter((t) => t.fecha >= d.hoy && (t.estado === "aceptado" || t.estado === "pendiente")).sort(ord);
    return d.turnos.filter((t) => t.fecha < d.hoy || ["realizado", "ausente", "rechazado", "cancelado"].includes(t.estado)).sort((a, b) => ord(b, a));
  }, [d, filtro]);

  const tabs: [Filtro, string, number?][] = [["pendientes", "Pendientes", stats.pend], ["hoy", "Hoy"], ["proximos", "Próximos"], ["historial", "Historial"]];
  return (
    <>
      <Titulo t="Turnos" sub="Los pedidos de la web llegan acá. Aceptá o rechazá con un mensaje ya armado.">
        <div className="flex gap-2">
          <Btn v="ghost" onClick={real.refrescar} aria-label="Actualizar">Actualizar</Btn>
          <Btn onClick={() => setNuevo(true)} disabled={!d}><Icon n="plus" className="h-4 w-4" />Nuevo turno</Btn>
        </div>
      </Titulo>
      {real.error && <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-700">{real.error}</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Por responder" valor={stats.pend} nota="pedidos pendientes" tono="amber" />
        <Stat label="Hoy" valor={stats.hoy} nota="turnos del día" />
        <Stat label="Próx. 7 días" valor={stats.sem} nota="confirmados" />
        {d?.porCobrar != null && <Stat label="Por cobrar" valor={peso(d.porCobrar)} nota="saldo de clientas" tono="rose" />}
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([k, t, n]) => (
          <button key={k} onClick={() => setFiltro(k)} className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all ${filtro === k ? "bg-brand text-white shadow-soft" : "bg-white text-slate-600 ring-1 ring-black/5 hover:bg-mint"}`}>
            {t}{n ? <span className={`rounded-full px-1.5 text-xs ${filtro === k ? "bg-white/25" : "bg-amber-100 text-amber-800"}`}>{n}</span> : null}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {real.cargando && <Card className="p-10 text-center text-slate-500">Cargando turnos…</Card>}
        {d && lista.map((t) => <Fila key={t.id} t={t} hoy={d.hoy} onAccion={(t, a) => setAccion({ t, a })} />)}
        {d && lista.length === 0 && <Card className="p-10 text-center text-slate-500">No hay turnos en esta lista.</Card>}
      </div>
      {accion && <MensajeModal turno={accion.t} accion={accion.a} onClose={() => setAccion(null)} />}
      {nuevo && d && <NuevoTurno onClose={() => setNuevo(false)} />}
    </>
  );
}
