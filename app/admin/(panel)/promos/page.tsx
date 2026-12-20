"use client";
import { useState } from "react";
import { useAviso } from "../../aviso";
import { llamar, useDatos } from "../../datos";
import { Btn, Campo, Card, Icon, Modal, Switch, Titulo, fechaCorta, inp, peso } from "../../ui";
import { hoyAR } from "@/lib/agenda";

interface Promo { id: number; titulo: string; descripcion: string | null; precio: number | null; servicioId: number | null; servicio: string | null; visible: boolean; desde: string | null; hasta: string | null }

function Editor({ p, servicios, onClose, onHecho }: { p: Promo | null; servicios: { id: number; nombre: string }[]; onClose: () => void; onHecho: () => void }) {
  const avisar = useAviso();
  const [t, setT] = useState(p?.titulo ?? ""); const [x, setX] = useState(p?.descripcion ?? ""); const [pr, setPr] = useState(p?.precio ? String(p.precio) : "");
  const [sv, setSv] = useState(p?.servicioId ? String(p.servicioId) : ""); const [d, setD] = useState(p?.desde ?? ""); const [h, setH] = useState(p?.hasta ?? "");
  const [err, setErr] = useState(""); const [env, setEnv] = useState(false);
  async function guardar() {
    setEnv(true); setErr("");
    const body = { titulo: t, descripcion: x, precio: Number(pr) || null, servicioId: sv ? Number(sv) : null, desde: d || null, hasta: h || null, ...(p ? {} : { visible: true }) };
    const r = p ? await llamar(`/api/admin/promos/${p.id}`, "PATCH", body) : await llamar("/api/admin/promos", "POST", body);
    setEnv(false);
    if (!r.ok) { setErr(r.error); return; }
    avisar(p ? "Promo guardada" : "Promo creada y publicada"); onHecho();
  }
  return (
    <Modal titulo={p ? "Editar promo" : "Nueva promo"} onClose={onClose}>
      <div className="space-y-4">
        <Campo label="Título"><input className={inp} value={t} maxLength={80} onChange={(e) => setT(e.target.value)} placeholder="Combo ojos" /></Campo>
        <Campo label="Descripción"><textarea className={`${inp} h-24 resize-none`} value={x} maxLength={500} onChange={(e) => setX(e.target.value)} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Precio ($)" hint="Vacío = sin precio"><input className={inp} inputMode="numeric" value={pr} onChange={(e) => setPr(e.target.value.replace(/\D/g, "").slice(0, 8))} /></Campo>
          <Campo label="Servicio para reservar" hint="Opcional"><select className={inp} value={sv} onChange={(e) => setSv(e.target.value)}><option value="">— Ninguno —</option>{servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>
          <Campo label="Válida desde" hint="Vacío = ya"><input type="date" className={inp} value={d} onChange={(e) => setD(e.target.value)} /></Campo>
          <Campo label="Válida hasta" hint="Vacío = sin vencimiento"><input type="date" className={inp} min={d || undefined} value={h} onChange={(e) => setH(e.target.value)} /></Campo>
        </div>
        {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn disabled={t.trim().length < 2 || env} onClick={guardar}>{env ? "Guardando…" : p ? "Guardar" : "Crear y publicar"}</Btn></div>
      </div>
    </Modal>
  );
}

export default function Promos() {
  const { datos, error, recargar } = useDatos<{ promos: Promo[] }>("/api/admin/promos");
  const sv = useDatos<{ servicios: { id: number; nombre: string }[] }>("/api/admin/servicios");
  const avisar = useAviso();
  const [edit, setEdit] = useState<Promo | "nueva" | null>(null);
  const hoy = hoyAR();

  async function cambiar(id: number, body: object) {
    const r = await llamar(`/api/admin/promos/${id}`, "PATCH", body);
    if (!r.ok) avisar(r.error);
    await recargar();
  }
  async function borrar(p: Promo) {
    if (!confirm(`¿Eliminar la promo "${p.titulo}"?`)) return;
    const r = await llamar(`/api/admin/promos/${p.id}`, "DELETE");
    if (!r.ok) { avisar(r.error); return; }
    avisar("Promo eliminada"); await recargar();
  }
  return (
    <>
      <Titulo t="Promos" sub="Armá promociones y activalas para que aparezcan en la web mientras estén vigentes.">
        <Btn onClick={() => setEdit("nueva")}><Icon n="plus" className="h-4 w-4" />Nueva promo</Btn>
      </Titulo>
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!datos && !error && <p className="py-10 text-center text-slate-500">Cargando…</p>}
      <div className="space-y-3">
        {(datos?.promos ?? []).map((p) => {
          const vencida = !!p.hasta && p.hasta < hoy, futura = !!p.desde && p.desde > hoy;
          const estado = !p.visible ? ["Oculta", "bg-slate-100 text-slate-500"] : vencida ? ["Vencida", "bg-slate-100 text-slate-500"] : futura ? [`Empieza el ${fechaCorta(p.desde!)}`, "bg-sky-100 text-sky-700"] : ["En la web", "bg-emerald-100 text-emerald-700"];
          return (
            <Card key={p.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="font-display text-2xl font-semibold text-ink">{p.titulo}</span><span className={`rounded-full px-2 py-0.5 text-xs ${estado[1]}`}>{estado[0]}</span></div>
                  {p.descripcion && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{p.descripcion}</p>}
                  <div className="mt-2 text-sm text-slate-500">
                    {p.precio ? <b className="text-brand-dark">{peso(p.precio)}</b> : "Sin precio"} · {p.hasta ? `hasta ${fechaCorta(p.hasta)}` : "sin vencimiento"}{p.servicio ? ` · reserva: ${p.servicio}` : ""}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <Switch on={p.visible} onChange={(v) => cambiar(p.id, { visible: v })} label={`Mostrar ${p.titulo} en la web`} />
                  <div className="flex gap-3">
                    <button onClick={() => setEdit(p)} className="text-sm font-medium text-brand hover:underline">Editar</button>
                    <button onClick={() => borrar(p)} className="text-slate-400 hover:text-rose-600" aria-label="Eliminar"><Icon n="trash" className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        {datos && datos.promos.length === 0 && <Card className="p-10 text-center text-slate-500">Todavía no hay promos.</Card>}
      </div>
      {edit && <Editor p={edit === "nueva" ? null : edit} servicios={sv.datos?.servicios ?? []} onClose={() => setEdit(null)} onHecho={() => { setEdit(null); recargar(); }} />}
    </>
  );
}
