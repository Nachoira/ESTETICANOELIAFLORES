"use client";
import { useCallback, useEffect, useState } from "react";
import { useDatos } from "../../datos";
import { Btn, Campo, Card, Modal, Switch, Titulo, inp } from "../../ui";

interface U { id: number; nombre: string; email: string; rol: "superadmin" | "admin" | "empleada"; activo: boolean; ultimo_acceso: string | null }
const ROL = { superadmin: "Superadministrador", admin: "Administradora", empleada: "Empleada" } as const;

const EVENTO: Record<string, string> = {
  login_ok: "Ingresó", login_superadmin: "Ingresó (superadmin)", login_fallido: "Intento de ingreso fallido", login_bloqueado: "Ingreso bloqueado por intentos",
  clave_cambiada: "Cambió su clave", usuario_creado: "Creó un usuario", rol_cambiado: "Cambió el rol de un usuario", usuario_activado: "Activó un usuario", usuario_desactivado: "Desactivó un usuario", clave_restablecida: "Restableció una clave", turno_creado: "Cargó un turno",
  turno_aceptado: "Aceptó un turno", turno_rechazado: "Rechazó un turno", turno_cancelado: "Canceló un turno", turno_realizado: "Marcó turno realizado", turno_ausente: "Marcó turno ausente",
  servicio_creado: "Creó un servicio", servicio_editado: "Editó un servicio", servicio_borrado: "Borró un servicio", horarios_editados: "Cambió el horario",
  bloqueo_creado: "Creó un bloqueo", bloqueo_borrado: "Quitó un bloqueo", config_editada: "Cambió la configuración", clienta_creada: "Creó una clienta",
  clienta_editada: "Editó una clienta", clienta_borrada: "Borró una clienta", movimiento_pago: "Registró un pago", movimiento_cargo: "Sumó un cargo",
  movimiento_anulado: "Anuló un movimiento", promo_creada: "Creó una promo", promo_editada: "Editó una promo", promo_borrada: "Borró una promo",
};

function Actividad() {
  const { datos, error } = useDatos<{ eventos: { id: number; cuando: string; evento: string; detalle: string | null; ip: string | null; usuario: string | null }[] }>("/api/admin/auditoria");
  const [abierto, setAbierto] = useState(false);
  return (
    <Card className="mt-5 p-5">
      <button onClick={() => setAbierto(!abierto)} className="flex w-full items-center justify-between text-left" aria-expanded={abierto}>
        <span className="font-display text-2xl font-semibold text-ink">Registro de actividad</span>
        <span className="text-sm font-medium text-brand">{abierto ? "Ocultar" : "Ver últimos 150 eventos"}</span>
      </button>
      {abierto && (
        <div className="mt-3 max-h-[28rem] overflow-auto">
          {error && <p className="text-sm text-rose-700">{error}</p>}
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-white text-slate-500"><tr><th className="py-2 pr-3">Cuándo</th><th className="pr-3">Quién</th><th className="pr-3">Qué</th><th className="pr-3">Detalle</th><th>IP</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(datos?.eventos ?? []).map((e) => (
                <tr key={e.id}><td className="whitespace-nowrap py-1.5 pr-3 text-slate-500">{e.cuando}</td><td className="pr-3">{e.usuario ?? "Superadmin / sistema"}</td>
                  <td className={`pr-3 ${e.evento.includes("fallido") || e.evento.includes("bloqueado") ? "font-medium text-rose-700" : ""}`}>{EVENTO[e.evento] ?? e.evento}</td><td className="pr-3 text-slate-500">{e.detalle ?? ""}</td><td className="whitespace-nowrap text-slate-400">{e.ip ?? ""}</td></tr>
              ))}
            </tbody>
          </table>
          {datos && datos.eventos.length === 0 && <p className="text-sm text-slate-400">Sin actividad registrada.</p>}
        </div>
      )}
    </Card>
  );
}

export default function Usuarios() {
  const [lista, setLista] = useState<U[]>([]);
  const [err, setErr] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const [clave, setClave] = useState<{ para: string; v: string } | null>(null);
  const [nombre, setNombre] = useState(""); const [email, setEmail] = useState(""); const [rol, setRol] = useState<"admin" | "empleada">("empleada");

  const cargar = useCallback(async () => {
    const r = await fetch("/api/admin/usuarios", { cache: "no-store" });
    if (r.ok) setLista((await r.json()).usuarios); else setErr("No se pudo cargar la lista.");
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  async function patch(id: number, body: object, para?: string) {
    setErr("");
    const r = await fetch(`/api/admin/usuarios/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error ?? "No se pudo guardar."); return; }
    if (d.claveTemporal && para) setClave({ para, v: d.claveTemporal });
    cargar();
  }
  async function crear() {
    setErr("");
    const r = await fetch("/api/admin/usuarios", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre, email, rol }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error ?? "No se pudo crear."); return; }
    setNuevo(false); setClave({ para: nombre, v: d.claveTemporal }); setNombre(""); setEmail(""); cargar();
  }

  return (
    <>
      <Titulo t="Usuarios" sub="Solo el superadministrador ve esta pantalla. Elegí quién entra y qué puede hacer.">
        <Btn onClick={() => setNuevo(true)}>+ Nuevo usuario</Btn>
      </Titulo>
      {err && <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-700">{err}</p>}
      <Card className="divide-y divide-slate-100">
        {lista.map((u) => (
          <div key={u.id} className={`flex flex-wrap items-center gap-3 p-4 ${u.activo ? "" : "opacity-60"}`}>
            <div className="min-w-[160px] flex-1">
              <div className="font-semibold text-ink">{u.nombre}</div>
              <div className="text-xs text-slate-500">{u.email} · {u.ultimo_acceso ? "último acceso " + new Date(u.ultimo_acceso).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "nunca entró"}</div>
            </div>
            {u.rol === "superadmin" ? <span className="rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">{ROL.superadmin}</span> : <>
              <select className={`${inp} w-auto`} value={u.rol} onChange={(e) => patch(u.id, { rol: e.target.value })} aria-label={`Rol de ${u.nombre}`}>
                <option value="admin">{ROL.admin}</option><option value="empleada">{ROL.empleada}</option>
              </select>
              <Btn small v="ghost" onClick={() => patch(u.id, { resetClave: true }, u.nombre)}>Restablecer clave</Btn>
              <Switch on={u.activo} onChange={(v) => patch(u.id, { activo: v })} label={`Acceso de ${u.nombre}`} />
            </>}
          </div>
        ))}
      </Card>
      <Card className="mt-5 p-5 text-sm text-slate-600">
        <b className="text-ink">Qué puede hacer cada rol</b>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><b>Superadministrador (vos):</b> todo, y además crea usuarios y cambia roles. Su clave está guardada en el servidor, no en la base, y no aparece en esta lista.</li>
          <li><b>Administradora:</b> turnos, agenda, clientas, cuentas, servicios, promos, horarios y configuración.</li>
          <li><b>Empleada:</b> turnos, agenda y clientas. No ve cuentas ni configuración.</li>
        </ul>
      </Card>
      <Actividad />
      {nuevo && (
        <Modal titulo="Nuevo usuario" onClose={() => setNuevo(false)}>
          <div className="space-y-4">
            <Campo label="Nombre"><input className={inp} value={nombre} onChange={(e) => setNombre(e.target.value)} /></Campo>
            <Campo label="Usuario" hint="Con el que va a ingresar. Ej: recepcion"><input className={inp} value={email} onChange={(e) => setEmail(e.target.value.toLowerCase())} autoCapitalize="none" /></Campo>
            <Campo label="Rol"><select className={inp} value={rol} onChange={(e) => setRol(e.target.value as "admin" | "empleada")}><option value="empleada">{ROL.empleada}</option><option value="admin">{ROL.admin}</option></select></Campo>
            <div className="flex justify-end gap-2"><Btn v="ghost" onClick={() => setNuevo(false)}>Cancelar</Btn><Btn disabled={!nombre.trim() || email.length < 3} onClick={crear}>Crear usuario</Btn></div>
          </div>
        </Modal>
      )}
      {clave && (
        <Modal titulo="Clave temporal" onClose={() => setClave(null)}>
          <p className="text-sm text-slate-600">Pasale esta clave a <b>{clave.para}</b>. <b>Se muestra una sola vez</b> y tendrá que cambiarla al entrar.</p>
          <div className="my-4 select-all rounded-2xl bg-mint p-4 text-center font-mono text-xl tracking-wider text-brand-dark">{clave.v}</div>
          <div className="flex justify-end"><Btn onClick={() => setClave(null)}>Listo</Btn></div>
        </Modal>
      )}
    </>
  );
}
