"use client";
import Link from "next/link";
import { useState } from "react";
import { useAviso } from "../../aviso";
import { llamar, useDatos } from "../../datos";
import { Btn, Campo, Card, Icon, Modal, Switch, Titulo, inp, peso } from "../../ui";
import { slugify } from "@/lib/slug";

interface Serv { id: number; nombre: string; descripcion: string | null; duracion: number; precio: number | null; visible: boolean; categoria: string | null; turnos: number }
interface Resp { servicios: Serv[]; categorias: string[] }

function Editor({ s, categorias, onClose, onHecho }: { s: Serv | null; categorias: string[]; onClose: () => void; onHecho: () => void }) {
  const avisar = useAviso();
  const [nombre, setNombre] = useState(s?.nombre ?? "");
  const [cat, setCat] = useState(s?.categoria ?? categorias[0] ?? "");
  const [catNueva, setCatNueva] = useState("");
  const [dur, setDur] = useState(String(s?.duracion ?? 45));
  const [precio, setPrecio] = useState(s?.precio ? String(s.precio) : "");
  const [desc, setDesc] = useState(s?.descripcion ?? "");
  const [visible, setVisible] = useState(s?.visible ?? true);
  const [err, setErr] = useState(""); const [env, setEnv] = useState(false);

  async function guardar() {
    setEnv(true); setErr("");
    const body = { nombre, categoria: cat === "__nueva" ? catNueva : cat, duracion: Number(dur), precio: Number(precio) || null, descripcion: desc, visible };
    const r = s ? await llamar(`/api/admin/servicios/${s.id}`, "PATCH", body) : await llamar("/api/admin/servicios", "POST", body);
    setEnv(false);
    if (!r.ok) { setErr(r.error); return; }
    avisar(s ? "Servicio guardado" : "Servicio agregado"); onHecho();
  }
  async function borrar() {
    if (!s || !confirm(`¿Borrar "${s.nombre}"?`)) return;
    const r = await llamar(`/api/admin/servicios/${s.id}`, "DELETE");
    if (!r.ok) { setErr(r.error); return; }
    avisar("Servicio borrado"); onHecho();
  }
  return (
    <Modal titulo={s ? "Editar servicio" : "Nuevo servicio"} onClose={onClose} ancho="max-w-xl">
      <div className="space-y-4">
        <Campo label="Nombre"><input className={inp} value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} /></Campo>
        <Campo label="Categoría">
          <select className={inp} value={cat} onChange={(e) => setCat(e.target.value)}>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value="__nueva">+ Nueva categoría…</option>
          </select>
        </Campo>
        {cat === "__nueva" && <Campo label="Nombre de la categoría"><input className={inp} value={catNueva} maxLength={60} onChange={(e) => setCatNueva(e.target.value)} /></Campo>}
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Duración (min)"><input className={inp} inputMode="numeric" value={dur} onChange={(e) => setDur(e.target.value.replace(/\D/g, "").slice(0, 3))} /></Campo>
          <Campo label="Precio ($)" hint="Vacío = a consultar"><input className={inp} inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value.replace(/\D/g, "").slice(0, 8))} /></Campo>
        </div>
        <Campo label="Descripción" hint="Es el texto de la página del servicio en la web. Separá los párrafos con una línea en blanco.">
          <textarea className={`${inp} h-36 resize-y`} value={desc} maxLength={1500} onChange={(e) => setDesc(e.target.value)} />
        </Campo>
        <label className="flex items-center gap-3 text-sm text-slate-600"><Switch on={visible} onChange={setVisible} label="Mostrar en la web" />Visible en la web y reservable</label>
        {err && <p role="alert" className="text-sm text-rose-700">{err}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {s ? <button onClick={borrar} className="text-xs text-slate-400 hover:text-rose-600">{s.turnos > 0 ? "Ya tuvo turnos: ocultalo en vez de borrarlo" : "Borrar servicio"}</button> : <span />}
          <div className="flex gap-2"><Btn v="ghost" onClick={onClose}>Cancelar</Btn><Btn disabled={env || nombre.trim().length < 2 || !Number(dur) || (cat === "__nueva" && !catNueva.trim())} onClick={guardar}>{env ? "Guardando…" : "Guardar"}</Btn></div>
        </div>
      </div>
    </Modal>
  );
}

export default function Servicios() {
  const { datos, error, recargar } = useDatos<Resp>("/api/admin/servicios");
  const avisar = useAviso();
  const [edit, setEdit] = useState<Serv | "nuevo" | null>(null);
  const todos = datos?.servicios ?? [];
  const cats = Array.from(new Set(todos.map((x) => x.categoria ?? "Sin categoría")));

  async function patch(id: number, body: object) {
    const r = await llamar(`/api/admin/servicios/${id}`, "PATCH", body);
    if (!r.ok) avisar(r.error);
    await recargar();
  }
  return (
    <>
      <Titulo t="Servicios" sub="Lo que esté visible se muestra en la web, tiene su página y se puede reservar.">
        <Btn onClick={() => setEdit("nuevo")}><Icon n="plus" className="h-4 w-4" />Nuevo servicio</Btn>
      </Titulo>
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {!datos && !error && <p className="py-10 text-center text-slate-500">Cargando…</p>}
      <div className="space-y-6">
        {cats.map((cat) => {
          const items = todos.filter((x) => (x.categoria ?? "Sin categoría") === cat);
          return (
            <section key={cat}>
              <h2 className="mb-2 font-display text-2xl font-semibold text-brand-dark">{cat}</h2>
              <Card className="divide-y divide-slate-100">
                {items.map((x, i) => (
                  <div key={x.id} className={`flex flex-wrap items-center gap-3 p-4 transition ${x.visible ? "" : "opacity-60"}`}>
                    <div className="flex flex-col">
                      <button disabled={i === 0} onClick={() => patch(x.id, { mover: "arriba" })} className="text-slate-400 hover:text-brand disabled:opacity-20" aria-label="Subir"><Icon n="izq" className="h-4 w-4 rotate-90" /></button>
                      <button disabled={i === items.length - 1} onClick={() => patch(x.id, { mover: "abajo" })} className="text-slate-400 hover:text-brand disabled:opacity-20" aria-label="Bajar"><Icon n="izq" className="h-4 w-4 -rotate-90" /></button>
                    </div>
                    <button onClick={() => setEdit(x)} className="min-w-[160px] flex-1 text-left">
                      <div className="font-semibold text-ink">{x.nombre}</div>
                      <div className="text-xs text-slate-500">{x.duracion} min · {x.precio ? peso(x.precio) : <span className="text-amber-700">Sin precio</span>} · {x.visible ? "Visible en la web" : "Oculto"}</div>
                    </button>
                    <Link href={`/servicios/${slugify(x.nombre)}`} target="_blank" className="text-xs font-medium text-brand hover:underline">Ver página</Link>
                    <Btn v="ghost" small onClick={() => setEdit(x)}>Editar</Btn>
                    <Switch on={x.visible} onChange={(v) => patch(x.id, { visible: v })} label={`Mostrar ${x.nombre}`} />
                  </div>
                ))}
              </Card>
            </section>
          );
        })}
      </div>
      {datos && todos.length === 0 && <Card className="p-10 text-center text-slate-500">Todavía no hay servicios.</Card>}
      <p className="mt-4 text-xs text-slate-400">Si un servicio no tiene precio, al marcar el turno como realizado no se carga nada en la cuenta de la clienta. El precio de cada turno se fija al reservar.</p>
      {edit && <Editor s={edit === "nuevo" ? null : edit} categorias={datos?.categorias ?? []} onClose={() => setEdit(null)} onHecho={() => { setEdit(null); recargar(); }} />}
    </>
  );
}
