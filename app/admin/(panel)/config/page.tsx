"use client";
import { useEffect, useState } from "react";
import { useAviso } from "../../aviso";
import { llamar, useDatos } from "../../datos";
import { Btn, Campo, Card, Titulo, inp, peso } from "../../ui";

interface Cfg {
  negocio: { nombre: string; whatsapp: string; whatsappServidor?: boolean; direccion: string; horarios: string; instagram: string; facebook: string; mapa: string; sobre: string; cargo: string; presentacion: string; foto: string; resenasUrl: string };
  transferencia: { alias: string; cbu: string; titular: string; sena_monto: number | null };
  agenda: { intervalo_min: number; anticipacion_horas: number; dias_hacia_adelante: number };
  plantillas: Record<string, string>;
}
const PL: [string, string, string][] = [
  ["solicitud", "Pedido de turno (lo envía la clienta)", "Es el texto que se arma en la web al pedir el turno."],
  ["aceptado", "Turno aceptado", "Al aceptar un turno."],
  ["rechazado", "Turno rechazado", "Al rechazar un pedido."],
  ["cancelado", "Turno cancelado", "Si cancelás uno ya confirmado."],
  ["recordatorio", "Recordatorio", "Para avisar el día antes."],
];
const num = (v: string, max: number) => v.replace(/\D/g, "").slice(0, String(max).length);

export default function Config() {
  const { datos, error, recargar } = useDatos<Cfg>("/api/admin/config");
  const avisar = useAviso();
  const [c, setC] = useState<Cfg | null>(null);
  const [sena, setSena] = useState(""); const [wsp, setWsp] = useState("");
  const [sucio, setSucio] = useState(false); const [env, setEnv] = useState(false); const [err, setErr] = useState("");

  useEffect(() => {
    if (!datos) return;
    setC(datos); setSena(datos.transferencia.sena_monto ? String(datos.transferencia.sena_monto) : "");
    setWsp(datos.negocio.whatsapp); setSucio(false);
  }, [datos]);
  if (!c) return <><Titulo t="Configuración" />{error ? <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : <p className="py-10 text-center text-slate-500">Cargando…</p>}</>;

  const set = (f: (x: Cfg) => Cfg) => { setC((p) => (p ? f(p) : p)); setSucio(true); };
  async function guardar() {
    if (!c) return;
    setEnv(true); setErr("");
    const r = await llamar("/api/admin/config", "PUT", {
      negocio: { ...c.negocio, whatsapp: wsp },
      transferencia: { ...c.transferencia, sena_monto: Number(sena) || null },
      agenda: c.agenda, plantillas: c.plantillas,
    });
    setEnv(false);
    if (!r.ok) { setErr(r.error); return; }
    avisar("Configuración guardada"); await recargar();
  }
  const falta = [!wsp && "WhatsApp del centro", !c.transferencia.alias && !c.transferencia.cbu && "alias o CBU", !Number(sena) && "monto de la seña"].filter(Boolean);

  return (
    <>
      <Titulo t="Configuración" sub="Datos del centro, transferencia y mensajes de WhatsApp.">
        <Btn disabled={!sucio || env} onClick={guardar}>{env ? "Guardando…" : "Guardar cambios"}</Btn>
      </Titulo>
      {falta.length > 0 && <p className="mb-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">Para que la reserva de la web funcione completa falta cargar: {falta.join(", ")}.</p>}
      {err && <p role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{err}</p>}
      {sucio && <p className="mb-4 text-xs text-amber-700">Tenés cambios sin guardar.</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="font-display text-2xl font-semibold">Centro</h2>
          <Campo label="Nombre"><input className={inp} value={c.negocio.nombre} maxLength={80} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, nombre: e.target.value } }))} /></Campo>
          <Campo label="WhatsApp del centro" hint={c.negocio.whatsappServidor ? "Este número está configurado en el servidor y se usa para los pedidos de turno." : "Con código de área, sin 0 ni 15 (ej. 3811234567). A este número llegan los pedidos de turno."}><input className={inp} inputMode="tel" disabled={!!c.negocio.whatsappServidor} value={wsp} onChange={(e) => { setWsp(e.target.value); setSucio(true); }} /></Campo>
        </Card>
        <Card className="space-y-4 p-5">
          <h2 className="font-display text-2xl font-semibold">Transferencia y seña</h2>
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Alias"><input className={inp} value={c.transferencia.alias} maxLength={30} onChange={(e) => set((p) => ({ ...p, transferencia: { ...p.transferencia, alias: e.target.value } }))} /></Campo>
            <Campo label="Seña ($)"><input className={inp} inputMode="numeric" value={sena} onChange={(e) => { setSena(num(e.target.value, 10_000_000)); setSucio(true); }} /></Campo>
          </div>
          <Campo label="CBU / CVU"><input className={inp} inputMode="numeric" value={c.transferencia.cbu} maxLength={22} onChange={(e) => set((p) => ({ ...p, transferencia: { ...p.transferencia, cbu: e.target.value.replace(/\D/g, "") } }))} /></Campo>
          <Campo label="Titular"><input className={inp} value={c.transferencia.titular} maxLength={80} onChange={(e) => set((p) => ({ ...p, transferencia: { ...p.transferencia, titular: e.target.value } }))} /></Campo>
          <p className="text-xs text-slate-400">La clienta ve estos datos al pedir el turno. {Number(sena) ? `Seña actual: ${peso(Number(sena))}. Al marcar "comprobante recibido" en un turno, la seña se registra sola como pago en su cuenta.` : "Sin monto de seña: no se registra ningún pago automático."}</p>
        </Card>
        <Card className="space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Datos que se muestran en la web</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Campo label="Dirección"><input className={inp} value={c.negocio.direccion} maxLength={120} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, direccion: e.target.value } }))} placeholder="Calle 123, Concepción" /></Campo>
            <Campo label="Horarios (texto)"><input className={inp} value={c.negocio.horarios} maxLength={120} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, horarios: e.target.value } }))} placeholder="Lunes a viernes de 9 a 19 hs" /></Campo>
            <Campo label="Instagram" hint="Usuario (@…) o link del perfil"><input className={inp} value={c.negocio.instagram} maxLength={100} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, instagram: e.target.value } }))} /></Campo>
            <Campo label="Facebook" hint="Link completo de la página"><input className={inp} value={c.negocio.facebook} maxLength={150} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, facebook: e.target.value } }))} /></Campo>
          </div>
          <Campo label="Mapa de Google" hint="En Google Maps: Compartir → Insertar un mapa → Copiar HTML. Pegalo acá."><textarea className={`${inp} h-20 resize-none`} value={c.negocio.mapa} maxLength={800} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, mapa: e.target.value } }))} /></Campo>
          <Campo label="Texto de la sección Nosotros" hint="Quiénes son y cómo trabajan. Si lo dejás vacío se muestra un texto general."><textarea className={`${inp} h-28 resize-none`} value={c.negocio.sobre} maxLength={800} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, sobre: e.target.value } }))} /></Campo>
          <p className="text-xs text-slate-400">Los cambios en la web se ven en 1 minuto aproximadamente. Lo que dejes vacío no se muestra.</p>
        </Card>
        <Card className="space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Presentación de Noelia en la web</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Campo label="Cargo o título" hint="Ej. Esteticista profesional"><input className={inp} value={c.negocio.cargo} maxLength={60} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, cargo: e.target.value } }))} /></Campo>
            <Campo label="Foto" hint="Ruta del archivo en la carpeta images (la sube Nacho). Vacío = se muestra el logo."><input className={inp} value={c.negocio.foto} maxLength={120} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, foto: e.target.value } }))} placeholder="/images/web/noelia.jpg" /></Campo>
          </div>
          <Campo label="Texto de presentación" hint="Quién es, su experiencia y cómo atiende. Si lo dejás vacío se muestra un texto breve general."><textarea className={`${inp} h-32 resize-none`} value={c.negocio.presentacion} maxLength={900} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, presentacion: e.target.value } }))} /></Campo>
          <Campo label="Link para dejar reseñas en Google" hint="Opcional. Si lo cargás, aparece el botón “Dejá tu opinión” en la sección de reseñas."><input className={inp} value={c.negocio.resenasUrl} maxLength={200} onChange={(e) => set((p) => ({ ...p, negocio: { ...p.negocio, resenasUrl: e.target.value } }))} placeholder="https://g.page/r/…" /></Campo>
        </Card>
        <Card className="space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Reglas de la agenda</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Campo label="Un horario cada (min)" hint="Entre 10 y 120"><input className={inp} inputMode="numeric" value={c.agenda.intervalo_min || ""} onChange={(e) => set((p) => ({ ...p, agenda: { ...p.agenda, intervalo_min: Number(num(e.target.value, 999)) } }))} /></Campo>
            <Campo label="Aviso previo (horas)" hint="Cuánto antes se puede reservar"><input className={inp} inputMode="numeric" value={c.agenda.anticipacion_horas} onChange={(e) => set((p) => ({ ...p, agenda: { ...p.agenda, anticipacion_horas: Number(num(e.target.value, 999)) } }))} /></Campo>
            <Campo label="Días hacia adelante" hint="Hasta cuántos días de anticipación"><input className={inp} inputMode="numeric" value={c.agenda.dias_hacia_adelante || ""} onChange={(e) => set((p) => ({ ...p, agenda: { ...p.agenda, dias_hacia_adelante: Number(num(e.target.value, 999)) } }))} /></Campo>
          </div>
        </Card>
        <Card className="space-y-4 p-5 lg:col-span-2">
          <h2 className="font-display text-2xl font-semibold">Mensajes de WhatsApp</h2>
          <p className="text-sm text-slate-500">Podés usar <code className="rounded bg-mint px-1.5 py-0.5 text-brand-dark">{"{nombre}"}</code> <code className="rounded bg-mint px-1.5 py-0.5 text-brand-dark">{"{servicio}"}</code> <code className="rounded bg-mint px-1.5 py-0.5 text-brand-dark">{"{fecha}"}</code> <code className="rounded bg-mint px-1.5 py-0.5 text-brand-dark">{"{hora}"}</code>.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {PL.map(([k, t, h]) => (
              <Campo key={k} label={t} hint={h}><textarea className={`${inp} h-28 resize-none`} maxLength={1000} value={c.plantillas[k] ?? ""} onChange={(e) => set((p) => ({ ...p, plantillas: { ...p.plantillas, [k]: e.target.value } }))} /></Campo>
            ))}
          </div>
        </Card>
      </div>
      <p className="mt-4 text-xs text-slate-400">Los usuarios del panel (administradoras y empleadas) los crea y administra el superadministrador desde la sección Usuarios.</p>
    </>
  );
}
