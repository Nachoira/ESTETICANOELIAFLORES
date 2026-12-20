"use client";
import { useEffect, useState } from "react";
import { useAviso } from "../../aviso";
import { llamar, useDatos } from "../../datos";
import { Btn, Campo, Card, Icon, Switch, Titulo, fechaCorta, inp } from "../../ui";
import { hoyAR } from "@/lib/agenda";

const NOM = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDEN = [1, 2, 3, 4, 5, 6, 0];
interface Franja { desde: string; hasta: string }
interface Bloqueo { id: number; motivo: string; fechaDesde: string; horaDesde: string; fechaHasta: string; horaHasta: string }
interface Resp { horarios: { dia: number; desde: string; hasta: string }[]; bloqueos: Bloqueo[] }

export default function Horarios() {
  const { datos, error, recargar } = useDatos<Resp>("/api/admin/horarios");
  const avisar = useAviso();
  const [dias, setDias] = useState<Record<number, Franja[]>>({});
  const [sucio, setSucio] = useState(false); const [guardando, setGuardando] = useState(false); const [errH, setErrH] = useState("");
  const [f, setF] = useState(hoyAR()); const [f2, setF2] = useState(""); const [todo, setTodo] = useState(true);
  const [d, setD] = useState("09:00"); const [h, setH] = useState("13:00"); const [m, setM] = useState(""); const [errB, setErrB] = useState(""); const [envB, setEnvB] = useState(false);

  useEffect(() => {
    if (!datos) return;
    const o: Record<number, Franja[]> = {};
    for (let i = 0; i < 7; i++) o[i] = datos.horarios.filter((x) => x.dia === i).map((x) => ({ desde: x.desde, hasta: x.hasta }));
    setDias(o); setSucio(false);
  }, [datos]);

  const cambiar = (n: number, fr: Franja[]) => { setDias((p) => ({ ...p, [n]: fr })); setSucio(true); };

  async function guardar() {
    setGuardando(true); setErrH("");
    const r = await llamar("/api/admin/horarios", "PUT", { dias: ORDEN.map((n) => ({ dia: n, franjas: dias[n] ?? [] })) });
    setGuardando(false);
    if (!r.ok) { setErrH(r.error); return; }
    avisar("Horario guardado: la web ya lo usa"); await recargar();
  }
  async function bloquear() {
    setEnvB(true); setErrB("");
    const r = await llamar<{ turnosAfectados: number }>("/api/admin/horarios/bloqueos", "POST", { fecha: f, fechaFin: todo && f2 ? f2 : undefined, todoElDia: todo, desde: d, hasta: h, motivo: m });
    setEnvB(false);
    if (!r.ok) { setErrB(r.error); return; }
    setM(""); setF2("");
    avisar(r.data.turnosAfectados > 0 ? `Bloqueado. Ojo: ya hay ${r.data.turnosAfectados} turno(s) en ese horario, avisales por WhatsApp.` : "Bloqueo guardado: ese horario ya no se ofrece");
    await recargar();
  }
  async function quitar(id: number) {
    const r = await llamar(`/api/admin/horarios/bloqueos/${id}`, "DELETE");
    if (!r.ok) { avisar(r.error); return; }
    avisar("Bloqueo quitado"); await recargar();
  }

  return (
    <>
      <Titulo t="Horarios y bloqueos" sub="Los turnos de la web solo se ofrecen dentro de estos horarios y fuera de los bloqueos." />
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold">Horario de atención</h2>
            <Btn small disabled={!sucio || guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar horario"}</Btn>
          </div>
          {errH && <p role="alert" className="mb-3 text-sm text-rose-700">{errH}</p>}
          {sucio && <p className="mb-3 text-xs text-amber-700">Tenés cambios sin guardar.</p>}
          {!datos && <p className="text-slate-500">Cargando…</p>}
          <div className="space-y-3">
            {datos && ORDEN.map((n) => {
              const fr = dias[n] ?? [];
              const activo = fr.length > 0;
              const set = (i: number, k: keyof Franja, v: string) => cambiar(n, fr.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
              return (
                <div key={n} className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className={`font-medium ${activo ? "text-ink" : "text-slate-400"}`}>{NOM[n]}</span>
                    <Switch on={activo} onChange={(v) => cambiar(n, v ? [{ desde: "09:00", hasta: "13:00" }] : [])} label={`Atiende ${NOM[n]}`} />
                  </div>
                  {activo && <div className="mt-2 space-y-2">
                    {fr.map((x, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <input type="time" className={`${inp} w-28`} value={x.desde} onChange={(e) => set(i, "desde", e.target.value)} />a
                        <input type="time" className={`${inp} w-28`} value={x.hasta} onChange={(e) => set(i, "hasta", e.target.value)} />
                        <button onClick={() => cambiar(n, fr.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600" aria-label="Quitar franja"><Icon n="x" className="h-4 w-4" /></button>
                      </div>
                    ))}
                    {fr.length < 4 && <button onClick={() => cambiar(n, [...fr, { desde: "16:00", hasta: "20:00" }])} className="text-sm font-medium text-brand hover:underline">+ Agregar franja</button>}
                  </div>}
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-400">Cambiar el horario no mueve ni cancela turnos que ya estén tomados.</p>
        </Card>
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="mb-3 font-display text-2xl font-semibold">Bloquear un día u horario</h2>
            <div className="space-y-3">
              <div className={`grid gap-3 ${todo ? "grid-cols-2" : ""}`}>
                <Campo label={todo ? "Desde el día" : "Día"}><input type="date" className={inp} min={hoyAR()} value={f} onChange={(e) => setF(e.target.value)} /></Campo>
                {todo && <Campo label="Hasta el día" hint="Vacío = un solo día"><input type="date" className={inp} min={f} value={f2} onChange={(e) => setF2(e.target.value)} /></Campo>}
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={todo} onChange={(e) => setTodo(e.target.checked)} className="h-4 w-4 accent-[#03757D]" />Todo el día (o varios días)</label>
              {!todo && <div className="grid grid-cols-2 gap-3"><Campo label="Desde"><input type="time" className={inp} value={d} onChange={(e) => setD(e.target.value)} /></Campo><Campo label="Hasta"><input type="time" className={inp} value={h} onChange={(e) => setH(e.target.value)} /></Campo></div>}
              <Campo label="Motivo"><input className={inp} value={m} maxLength={120} onChange={(e) => setM(e.target.value)} placeholder="Feriado, vacaciones, capacitación…" /></Campo>
              {errB && <p role="alert" className="text-sm text-rose-700">{errB}</p>}
              <Btn className="w-full" disabled={!f || envB} onClick={bloquear}>{envB ? "Guardando…" : "Bloquear"}</Btn>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 font-display text-2xl font-semibold">Bloqueos cargados</h2>
            <ul className="space-y-2">
              {(datos?.bloqueos ?? []).map((b) => {
                const dia = b.horaDesde === "00:00" && b.horaHasta === "00:00";
                const ult = dia ? new Date(Date.parse(b.fechaHasta + "T00:00:00Z") - 86400000).toISOString().slice(0, 10) : b.fechaHasta;
                return (
                  <li key={b.id} className="flex items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm">
                    <span><b className="text-rose-800">{fechaCorta(b.fechaDesde)}{dia && ult !== b.fechaDesde ? ` al ${fechaCorta(ult)}` : ""}</b> · {dia ? "todo el día" : `${b.horaDesde} a ${b.horaHasta}`} · {b.motivo}</span>
                    <button onClick={() => quitar(b.id)} className="text-rose-400 hover:text-rose-700" aria-label="Quitar bloqueo"><Icon n="trash" className="h-4 w-4" /></button>
                  </li>
                );
              })}
              {datos && datos.bloqueos.length === 0 && <li className="text-sm text-slate-400">No hay bloqueos.</li>}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
