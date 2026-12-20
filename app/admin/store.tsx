"use client";
// Estado de DEMO del panel: todo vive en memoria (se reinicia al recargar).
// Cuando se conecte la base, cada acción de este archivo pasa a ser una llamada a la API.
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { diaSemana, hoyAR, sumarDias } from "@/lib/agenda";
import { armarMensaje, fechaLarga, linkWhatsApp } from "@/lib/mensajes";

export type Estado = "pendiente" | "aceptado" | "rechazado" | "cancelado" | "realizado" | "ausente";
export interface Servicio { id: number; nombre: string; categoria: string; duracion: number; precio: number; visible: boolean }
export interface Clienta { id: number; nombre: string; tel: string; notas: string }
export interface Turno { id: number; clientaId: number; servicioId: number; fecha: string; hora: string; estado: Estado; origen: "web" | "panel"; comprobante: boolean }
export interface Movimiento { id: number; clientaId: number; tipo: "cargo" | "pago"; monto: number; fecha: string; nota: string; medio?: string }
export interface Promo { id: number; titulo: string; texto: string; precio: string; hasta: string; activa: boolean }
export interface Franja { d: string; h: string }
export interface DiaHorario { dia: number; activo: boolean; franjas: Franja[] }
export interface Bloqueo { id: number; fecha: string; desde: string; hasta: string; motivo: string }
export interface Cfg { nombre: string; whatsapp: string; alias: string; cbu: string; titular: string; sena: number; intervalo: number; anticipacion: number; dias: number }
export type Plantillas = Record<"solicitud" | "aceptado" | "rechazado" | "cancelado" | "recordatorio", string>;

const hoy = hoyAR();
// Fechas de ejemplo siempre en día hábil (lun a vie), para que coincidan con el horario de atención.
const d = (n: number) => {
  let f = sumarDias(hoy, n);
  while (diaSemana(f) === 0 || diaSemana(f) === 6) f = sumarDias(f, n > 0 ? 1 : -1);
  return f;
};

const SERVICIOS: Servicio[] = [
  { id: 1, nombre: "Depilación sistema español", categoria: "Depilación", duracion: 45, precio: 18000, visible: true },
  { id: 2, nombre: "Lifting de pestañas", categoria: "Lifting, laminado y henna", duracion: 60, precio: 28000, visible: true },
  { id: 3, nombre: "Laminado de cejas", categoria: "Lifting, laminado y henna", duracion: 45, precio: 22000, visible: true },
  { id: 4, nombre: "Madero terapia", categoria: "Masoterapia", duracion: 60, precio: 30000, visible: true },
  { id: 5, nombre: "Diseño de cejas", categoria: "Diseño de cejas", duracion: 30, precio: 12000, visible: true },
  { id: 6, nombre: "Henna en cejas", categoria: "Lifting, laminado y henna", duracion: 30, precio: 15000, visible: true },
  { id: 7, nombre: "Masajes descontracturantes", categoria: "Masoterapia", duracion: 60, precio: 26000, visible: false },
];
const CLIENTAS: Clienta[] = [
  { id: 1, nombre: "Lucía Fernández", tel: "5493815550101", notas: "Piel sensible. Prefiere turnos a la tarde." },
  { id: 2, nombre: "Camila Rojas", tel: "5493815550102", notas: "" },
  { id: 3, nombre: "Valentina Paz", tel: "5493815550103", notas: "Alergia al látex." },
  { id: 4, nombre: "Sofía Medina", tel: "5493815550104", notas: "" },
  { id: 5, nombre: "Agustina Díaz", tel: "5493815550105", notas: "Viene con su hermana." },
  { id: 6, nombre: "Martina Suárez", tel: "5493815550106", notas: "" },
];
const TURNOS: Turno[] = [
  { id: 1, clientaId: 1, servicioId: 2, fecha: d(0), hora: "10:00", estado: "aceptado", origen: "web", comprobante: true },
  { id: 2, clientaId: 3, servicioId: 5, fecha: d(0), hora: "12:00", estado: "pendiente", origen: "web", comprobante: false },
  { id: 3, clientaId: 2, servicioId: 4, fecha: d(0), hora: "17:00", estado: "aceptado", origen: "panel", comprobante: true },
  { id: 4, clientaId: 4, servicioId: 1, fecha: d(1), hora: "09:30", estado: "pendiente", origen: "web", comprobante: true },
  { id: 5, clientaId: 5, servicioId: 3, fecha: d(1), hora: "16:00", estado: "aceptado", origen: "web", comprobante: true },
  { id: 6, clientaId: 6, servicioId: 6, fecha: d(2), hora: "11:00", estado: "pendiente", origen: "web", comprobante: false },
  { id: 7, clientaId: 1, servicioId: 5, fecha: d(3), hora: "18:00", estado: "aceptado", origen: "web", comprobante: true },
  { id: 8, clientaId: 2, servicioId: 2, fecha: d(-2), hora: "10:00", estado: "realizado", origen: "web", comprobante: true },
  { id: 9, clientaId: 3, servicioId: 4, fecha: d(-3), hora: "17:00", estado: "realizado", origen: "web", comprobante: true },
  { id: 10, clientaId: 4, servicioId: 1, fecha: d(-5), hora: "09:00", estado: "ausente", origen: "web", comprobante: false },
  { id: 11, clientaId: 5, servicioId: 5, fecha: d(-6), hora: "16:30", estado: "realizado", origen: "panel", comprobante: true },
  { id: 12, clientaId: 6, servicioId: 3, fecha: d(-1), hora: "12:00", estado: "rechazado", origen: "web", comprobante: false },
];
const MOVS: Movimiento[] = [
  { id: 1, clientaId: 2, tipo: "cargo", monto: 28000, fecha: d(-2), nota: "Lifting de pestañas" },
  { id: 2, clientaId: 2, tipo: "pago", monto: 10000, fecha: d(-2), nota: "Seña", medio: "Transferencia" },
  { id: 3, clientaId: 3, tipo: "cargo", monto: 30000, fecha: d(-3), nota: "Madero terapia" },
  { id: 4, clientaId: 3, tipo: "pago", monto: 30000, fecha: d(-3), nota: "Pago total", medio: "Efectivo" },
  { id: 5, clientaId: 5, tipo: "cargo", monto: 12000, fecha: d(-6), nota: "Diseño de cejas" },
  { id: 6, clientaId: 5, tipo: "pago", monto: 5000, fecha: d(-6), nota: "Seña", medio: "Transferencia" },
  { id: 7, clientaId: 1, tipo: "cargo", monto: 18000, fecha: d(-20), nota: "Depilación sistema español" },
  { id: 8, clientaId: 1, tipo: "pago", monto: 18000, fecha: d(-20), nota: "Pago total", medio: "Efectivo" },
];
const PROMOS: Promo[] = [
  { id: 1, titulo: "Combo ojos", texto: "Lifting de pestañas + laminado de cejas a precio especial.", precio: "$45.000", hasta: d(20), activa: true },
  { id: 2, titulo: "Día de la madre", texto: "Madero terapia + diseño de cejas.", precio: "$38.000", hasta: d(-10), activa: false },
];
const HORARIOS: DiaHorario[] = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({
  dia, activo: dia >= 1 && dia <= 5,
  franjas: dia >= 1 && dia <= 5 ? [{ d: "09:00", h: "13:00" }, { d: "16:00", h: "20:00" }] : [],
}));
const CFG: Cfg = { nombre: "Noelia Flores · Centro de Estética", whatsapp: "5493865575938", alias: "noelia.estetica", cbu: "0000003100012345678901", titular: "Noelia Flores", sena: 15000, intervalo: 30, anticipacion: 2, dias: 60 };
const PLANTILLAS: Plantillas = {
  solicitud: "Hola! Soy {nombre}. Quiero reservar *{servicio}* el {fecha} a las {hora}. Te adjunto el comprobante de la seña.",
  aceptado: "Hola {nombre}! Tu turno de *{servicio}* quedó confirmado para el {fecha} a las {hora}. Te esperamos!",
  rechazado: "Hola {nombre}! Lamentablemente no podemos tomar tu turno de {servicio} del {fecha} a las {hora}. Escribinos y buscamos otro horario.",
  cancelado: "Hola {nombre}! Tuvimos que cancelar tu turno de {servicio} del {fecha} a las {hora}. Disculpá las molestias, reprogramamos cuando quieras.",
  recordatorio: "Hola {nombre}! Te recordamos tu turno de *{servicio}* el {fecha} a las {hora}. Cualquier cambio avisanos con tiempo.",
};

export type Accion = "aceptado" | "rechazado" | "cancelado" | "recordatorio";

interface Store {
  hoy: string;
  servicios: Servicio[]; clientas: Clienta[]; turnos: Turno[]; movs: Movimiento[]; promos: Promo[];
  horarios: DiaHorario[]; bloqueos: Bloqueo[]; cfg: Cfg; plantillas: Plantillas;
  toast: string | null; avisar: (m: string) => void;
  servicio: (id: number) => Servicio; clienta: (id: number) => Clienta;
  fin: (t: Turno) => string;
  saldo: (clientaId: number) => { cargos: number; pagos: number; debe: number };
  setEstado: (id: number, e: Estado) => void;
  toggleComprobante: (id: number) => void;
  mensaje: (t: Turno, tipo: Accion) => string;
  wsp: (tel: string, texto: string) => string;
  addTurno: (t: Omit<Turno, "id" | "origen" | "comprobante" | "estado">, nueva?: { nombre: string; tel: string }) => void;
  addPago: (clientaId: number, monto: number, medio: string, nota: string) => void;
  addCargo: (clientaId: number, monto: number, nota: string) => void;
  setClienta: (id: number, p: Partial<Clienta>) => void;
  setServicio: (id: number, p: Partial<Servicio>) => void;
  addServicio: (s: Omit<Servicio, "id">) => void;
  setPromo: (id: number, p: Partial<Promo>) => void;
  addPromo: (p: Omit<Promo, "id">) => void;
  delPromo: (id: number) => void;
  setHorario: (dia: number, p: Partial<DiaHorario>) => void;
  addBloqueo: (b: Omit<Bloqueo, "id">) => void;
  delBloqueo: (id: number) => void;
  setCfg: (p: Partial<Cfg>) => void;
  setPlantilla: (k: keyof Plantillas, v: string) => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("fuera del provider"); return s; };

let nextId = 1000;
const nid = () => ++nextId;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [servicios, setServicios] = useState(SERVICIOS);
  const [clientas, setClientas] = useState(CLIENTAS);
  const [turnos, setTurnos] = useState(TURNOS);
  const [movs, setMovs] = useState(MOVS);
  const [promos, setPromos] = useState(PROMOS);
  const [horarios, setHorarios] = useState(HORARIOS);
  const [bloqueos, setBloqueos] = useState<Bloqueo[]>([{ id: 1, fecha: d(9), desde: "00:00", hasta: "23:59", motivo: "Feriado" }]);
  const [cfg, setCfgS] = useState(CFG);
  const [plantillas, setPl] = useState(PLANTILLAS);
  const [toast, setToast] = useState<string | null>(null);

  const avisar = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(null), 2600); }, []);
  const servicio = useCallback((id: number) => servicios.find((s) => s.id === id)!, [servicios]);
  const clienta = useCallback((id: number) => clientas.find((c) => c.id === id)!, [clientas]);
  const fin = useCallback((t: Turno) => {
    const [h, m] = t.hora.split(":").map(Number);
    const tot = h * 60 + m + servicio(t.servicioId).duracion;
    return `${String(Math.floor(tot / 60)).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`;
  }, [servicio]);
  const saldo = useCallback((cid: number) => {
    const m = movs.filter((x) => x.clientaId === cid);
    const cargos = m.filter((x) => x.tipo === "cargo").reduce((a, x) => a + x.monto, 0);
    const pagos = m.filter((x) => x.tipo === "pago").reduce((a, x) => a + x.monto, 0);
    return { cargos, pagos, debe: cargos - pagos };
  }, [movs]);

  const value = useMemo<Store>(() => ({
    hoy, servicios, clientas, turnos, movs, promos, horarios, bloqueos, cfg, plantillas, toast, avisar, servicio, clienta, fin, saldo,
    setEstado: (id, e) => {
      const t = turnos.find((x) => x.id === id);
      setTurnos((p) => p.map((x) => (x.id === id ? { ...x, estado: e } : x)));
      // Al marcar "realizado" se genera el cargo en la cuenta corriente (una sola vez).
      if (t && e === "realizado" && !movs.some((m) => m.nota.startsWith(`#${id} `))) {
        const s = servicio(t.servicioId);
        setMovs((p) => [...p, { id: nid(), clientaId: t.clientaId, tipo: "cargo", monto: s.precio, fecha: hoy, nota: `#${id} ${s.nombre}` }]);
      }
    },
    toggleComprobante: (id) => setTurnos((p) => p.map((x) => (x.id === id ? { ...x, comprobante: !x.comprobante } : x))),
    mensaje: (t, tipo) => {
      const c = clienta(t.clientaId), s = servicio(t.servicioId);
      return armarMensaje(plantillas[tipo], { nombre: c.nombre.split(" ")[0], servicio: s.nombre, fecha: fechaLarga(t.fecha), hora: t.hora });
    },
    wsp: (tel, texto) => linkWhatsApp(tel, texto),
    addTurno: (t, nueva) => {
      let cid = t.clientaId;
      if (nueva) { cid = nid(); setClientas((p) => [...p, { id: cid, nombre: nueva.nombre, tel: nueva.tel, notas: "" }]); }
      setTurnos((p) => [...p, { ...t, clientaId: cid, id: nid(), estado: "aceptado", origen: "panel", comprobante: false }]);
    },
    addPago: (cid, monto, medio, nota) => setMovs((p) => [...p, { id: nid(), clientaId: cid, tipo: "pago", monto, fecha: hoy, nota, medio }]),
    addCargo: (cid, monto, nota) => setMovs((p) => [...p, { id: nid(), clientaId: cid, tipo: "cargo", monto, fecha: hoy, nota }]),
    setClienta: (id, p) => setClientas((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x))),
    setServicio: (id, p) => setServicios((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x))),
    addServicio: (s) => setServicios((a) => [...a, { ...s, id: nid() }]),
    setPromo: (id, p) => setPromos((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x))),
    addPromo: (p) => setPromos((a) => [{ ...p, id: nid() }, ...a]),
    delPromo: (id) => setPromos((a) => a.filter((x) => x.id !== id)),
    setHorario: (dia, p) => setHorarios((a) => a.map((x) => (x.dia === dia ? { ...x, ...p } : x))),
    addBloqueo: (b) => setBloqueos((a) => [...a, { ...b, id: nid() }]),
    delBloqueo: (id) => setBloqueos((a) => a.filter((x) => x.id !== id)),
    setCfg: (p) => setCfgS((a) => ({ ...a, ...p })),
    setPlantilla: (k, v) => setPl((a) => ({ ...a, [k]: v })),
  }), [servicios, clientas, turnos, movs, promos, horarios, bloqueos, cfg, plantillas, toast, avisar, servicio, clienta, fin, saldo]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
