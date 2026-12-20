"use client";
import { useState } from "react";
import { diaSemana, sumarDias } from "@/lib/agenda";
import MensajeModal from "../../Mensaje";
import { useReal, type Accion, type TurnoR } from "../../real";
import { useAviso } from "../../aviso";
import { Badge, Btn, Card, Icon, Modal, Titulo, peso } from "../../ui";

const H0 = 8, H1 = 21, PX = 60; // de 8 a 21 hs, 60px por hora
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const min = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
const COLOR: Record<string, string> = {
  pendiente: "bg-amber-100 border-amber-400 text-amber-900",
  aceptado: "bg-emerald-100 border-emerald-500 text-emerald-900",
  realizado: "bg-sky-100 border-sky-400 text-sky-900",
  ausente: "bg-orange-100 border-orange-400 text-orange-900",
};

export default function Agenda() {
  const real = useReal(); const avisar = useAviso();
  const d = real.datos;
  const lunes = (f: string) => sumarDias(f, -((diaSemana(f) + 6) % 7));
  const [ini, setIni] = useState<string | null>(null);
  const [selId, setSelId] = useState<number | null>(null);
  const [accion, setAccion] = useState<Accion | null>(null);

  if (!d) return <Card className="p-10 text-center text-slate-500">{real.error || "Cargando agenda…"}</Card>;
  const desde = ini ?? lunes(d.hoy);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(desde, i));
  const horas = Array.from({ length: H1 - H0 }, (_, i) => H0 + i);
  const rango = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });
  const sel: TurnoR | undefined = d.turnos.find((x) => x.id === selId);

  return (
    <>
      <Titulo t="Agenda" sub={`Semana del ${rango.format(new Date(desde + "T12:00:00Z"))} al ${rango.format(new Date(dias[6] + "T12:00:00Z"))}`}>
        <div className="flex gap-2">
          <Btn v="ghost" small onClick={() => setIni(sumarDias(desde, -7))} aria-label="Semana anterior"><Icon n="izq" className="h-4 w-4" /></Btn>
          <Btn v="soft" small onClick={() => setIni(lunes(d.hoy))}>Hoy</Btn>
          <Btn v="ghost" small onClick={() => setIni(sumarDias(desde, 7))} aria-label="Semana siguiente"><Icon n="der" className="h-4 w-4" /></Btn>
        </div>
      </Titulo>
      <Card className="overflow-x-auto">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-100">
            <div />
            {dias.map((f) => {
              const hoy = f === d.hoy;
              return (
                <div key={f} className={`py-3 text-center ${hoy ? "bg-mint" : ""}`}>
                  <div className="text-xs uppercase text-slate-500">{DIAS[diaSemana(f)]}</div>
                  <div className={`mx-auto mt-0.5 flex h-8 w-8 items-center justify-center rounded-full font-display text-lg font-semibold ${hoy ? "bg-brand text-white" : "text-ink"}`}>{Number(f.slice(8))}</div>
                </div>
              );
            })}
          </div>
          <div className="relative grid grid-cols-[56px_repeat(7,1fr)]" style={{ height: (H1 - H0) * PX }}>
            <div>{horas.map((h) => <div key={h} className="pr-2 pt-0.5 text-right text-xs text-slate-400" style={{ height: PX }}>{h}:00</div>)}</div>
            {dias.map((f) => {
              const franjas = d.horarios.filter((x) => x.dia === diaSemana(f));
              const ts = d.turnos.filter((t) => t.fecha === f && ["pendiente", "aceptado", "realizado", "ausente"].includes(t.estado));
              const bl = d.bloqueos
                .filter((b) => b.desde <= f + " 23:59" && b.hasta > f + " 00:00")
                .map((b) => ({ ...b, a: b.desde < f + " 00:00" ? "00:00" : b.desde.slice(11), z: b.hasta > f + " 23:59" ? "23:59" : b.hasta.slice(11) }));
              return (
                <div key={f} className="relative border-l border-slate-100" style={{ backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${PX - 1}px, #eef2f3 ${PX - 1}px, #eef2f3 ${PX}px)` }}>
                  {franjas.length === 0 && <div className="absolute inset-0 bg-slate-50/80" style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent 0 8px, rgba(0,0,0,.025) 8px 16px)" }} />}
                  {franjas.map((fr, i) => (
                    <div key={i} className="absolute inset-x-0 bg-mint/50" style={{ top: ((min(fr.desde) - H0 * 60) / 60) * PX, height: ((min(fr.hasta) - min(fr.desde)) / 60) * PX }} />
                  ))}
                  {bl.map((b) => (
                    <div key={b.id} className="absolute inset-x-0 z-10 flex items-center justify-center bg-rose-100/80 px-1 text-center text-xs font-medium text-rose-700"
                      style={{ top: Math.max(0, ((min(b.a) - H0 * 60) / 60) * PX), height: ((Math.min(min(b.z), H1 * 60) - Math.max(min(b.a), H0 * 60)) / 60) * PX }}>
                      Bloqueado{b.motivo ? ` · ${b.motivo}` : ""}
                    </div>
                  ))}
                  {ts.map((t) => (
                    <button key={t.id} onClick={() => setSelId(t.id)}
                      className={`absolute inset-x-1 z-20 overflow-hidden rounded-lg border-l-4 px-2 py-1 text-left text-xs shadow-sm transition-all hover:z-30 hover:scale-[1.03] hover:shadow-lg ${COLOR[t.estado]}`}
                      style={{ top: ((min(t.hora) - H0 * 60) / 60) * PX + 1, height: (t.duracion / 60) * PX - 2 }}>
                      <div className="truncate font-semibold">{t.nombre}</div>
                      <div className="truncate opacity-80">{t.servicio}</div>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
        {[["Pendiente", "bg-amber-300"], ["Confirmado", "bg-emerald-400"], ["Realizado", "bg-sky-300"], ["No vino", "bg-orange-300"], ["Bloqueado", "bg-rose-300"]].map(([t, c]) => <span key={t} className="flex items-center gap-1.5"><i className={`h-3 w-3 rounded ${c}`} />{t}</span>)}
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-mint ring-1 ring-brand/20" />Horario de atención</span>
      </div>

      {sel && !accion && (
        <Modal titulo={sel.nombre} onClose={() => setSelId(null)}>
          <div className="space-y-1 text-sm text-slate-600">
            <div><Badge e={sel.estado} /></div>
            <div className="pt-2"><b className="text-ink">{sel.servicio}</b> · {sel.precio > 0 ? peso(sel.precio) : "sin precio cargado"}</div>
            <div>{sel.fecha.split("-").reverse().join("/")} · {sel.hora} a {sel.fin} hs</div>
            {sel.notas && <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-900">Nota: {sel.notas}</div>}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {sel.estado === "pendiente" && <><Btn small onClick={() => setAccion("aceptado")}>Aceptar</Btn><Btn small v="danger" onClick={() => setAccion("rechazado")}>Rechazar</Btn></>}
            {sel.estado === "aceptado" && <>
              <Btn small v="wsp" onClick={() => setAccion("recordatorio")}><Icon n="wsp" className="h-4 w-4" />Recordatorio</Btn>
              {sel.fecha <= d.hoy && <Btn small v="soft" onClick={async () => { const e = await real.cambiar(sel.id, { estado: "realizado" }); avisar(e ?? "Marcado como realizado"); setSelId(null); }}>Realizado</Btn>}
              <Btn small v="danger" onClick={() => setAccion("cancelado")}>Cancelar</Btn>
            </>}
          </div>
        </Modal>
      )}
      {sel && accion && <MensajeModal turno={sel} accion={accion} onClose={() => { setAccion(null); setSelId(null); }} />}
    </>
  );
}
