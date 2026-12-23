"use client";
import { useState } from "react";
import { useAviso } from "../../aviso";
import { llamar, useDatos } from "../../datos";
import { Btn, Campo, Card, Icon, Modal, Switch, Titulo, fechaCorta, inp } from "../../ui";

interface Resena { id: number; nombre: string; texto: string; estrellas: number; servicio: string | null; visible: boolean; fecha: string }

const Estrellas = ({ n, onPick }: { n: number; onPick?: (v: number) => void }) => (
  <span className="inline-flex" aria-label={`${n} de 5 estrellas`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <button key={i} type="button" disabled={!onPick} onClick={() => onPick?.(i)} aria-label={`${i} estrellas`} className={`text-xl leading-none ${i <= n ? "text-amber-400" : "text-slate-300"} ${onPick ? "cursor-pointer" : "cursor-default"}`}>★</button>
    ))}
  </span>
);

function Editor({ r, onClose, onHecho }: { r: Resena | null; onClose: () => void; onHecho: () => void }) {
  const avisar = useAviso();
  const [n, setN] = useState(r?.nombre ?? ""); const [t, setT] = useState(r?.texto ?? ""); const [e, setE] = useState(r?.estrellas ?? 5); const [s, setS] = useState(r?.servicio ?? "");
  const [err, setErr] = useState(""); const [env, setEnv] = useState(false);
  async function guardar() {
    setEnv(true); setErr("");
    const body = { nombre: n, texto: t, estrellas: e, servicio: s, ...(r ? {} : { visible: true }) };
    const x = r ? await llamar(`/api/admin/resenas/${r.id}`, "PATCH", body) : await llamar("/api/admin/resenas", "POST", body);
    setEnv(false);
    if (!x.ok) { setErr(x.error); return; }
    avisar(r ? "Reseña guardada" : "Reseña publicada"); onHecho();
  }
  return (
    <Modal titulo={r ? "Editar reseña" : "Nueva reseña"} onClose={onClose}>
      <div className="space-y-4">
        <Campo label="Nombre de la clienta" hint="Como quiere que aparezca (ej. María G.)"><input className={inp} value={n} maxLength={60} onChange={(x) => setN(x.target.value)} /></Campo>
        <Campo label="Lo que dijo" hint="Copiá su opinión tal cual la escribió"><textarea className={`${inp} h-28 resize-none`} value={t} maxLength={500} onChange={(x) => setT(x.target.value)} /></Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Estrellas"><div className="py-1.5"><Estrellas n={e} onPick={setE} /></div></Campo>
          <Campo label="Servicio" hint="Opcional"><input className={inp} value={s} maxLength={80} onChange={(x) => setS(x.target.value)} placeholder="Laminado de cejas" /></Campo>
        </div>
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Cargá solo opiniones reales y con permiso de la clienta.</p>
        {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
        <div className="flex justify-end gap-2"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn disabled={n.trim().length < 2 || t.trim().length < 10 || env} onClick={guardar}>{env ? "Guardando…" : r ? "Guardar" : "Publicar"}</Btn></div>
      </div>
    </Modal>
  );
}

export default function Resenas() {
  const { datos, error, recargar } = useDatos<{ resenas: Resena[] }>("/api/admin/resenas");
  const avisar = useAviso();
  const [edit, setEdit] = useState<Resena | "nueva" | null>(null);
  async function cambiar(id: number, body: object) {
    const r = await llamar(`/api/admin/resenas/${id}`, "PATCH", body);
    if (!r.ok) avisar(r.error);
    await recargar();
  }
  async function borrar(x: Resena) {
    if (!confirm(`¿Eliminar la reseña de ${x.nombre}?`)) return;
    const r = await llamar(`/api/admin/resenas/${x.id}`, "DELETE");
    if (!r.ok) { avisar(r.error); return; }
    avisar("Reseña eliminada"); await recargar();
  }
  return (
    <>
      <Titulo t="Reseñas" sub="Opiniones de tus clientas. Las que estén activadas se muestran en la web.">
        <Btn onClick={() => setEdit("nueva")}><Icon n="plus" className="h-4 w-4" />Nueva reseña</Btn>
      </Titulo>
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!datos && !error && <p className="py-10 text-center text-slate-500">Cargando…</p>}
      <div className="space-y-3">
        {(datos?.resenas ?? []).map((x) => (
          <Card key={x.id} className="p-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-ink">{x.nombre}</span><Estrellas n={x.estrellas} />{!x.visible && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Oculta</span>}</div>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600">“{x.texto}”</p>
                <p className="mt-1 text-xs text-slate-400">{x.servicio ? `${x.servicio} · ` : ""}cargada el {fechaCorta(x.fecha)}</p>
              </div>
              <div className="flex flex-col items-end gap-3">
                <Switch on={x.visible} onChange={(v) => cambiar(x.id, { visible: v })} label={`Mostrar reseña de ${x.nombre} en la web`} />
                <div className="flex gap-3">
                  <button onClick={() => setEdit(x)} className="text-sm font-medium text-brand hover:underline">Editar</button>
                  <button onClick={() => borrar(x)} className="text-slate-400 hover:text-rose-600" aria-label="Eliminar"><Icon n="trash" className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          </Card>
        ))}
        {datos && datos.resenas.length === 0 && <Card className="p-10 text-center text-slate-500">Todavía no hay reseñas. Cuando una clienta te escriba una opinión, cargala acá y aparece en la web.</Card>}
      </div>
      {edit && <Editor r={edit === "nueva" ? null : edit} onClose={() => setEdit(null)} onHecho={() => { setEdit(null); recargar(); }} />}
    </>
  );
}
