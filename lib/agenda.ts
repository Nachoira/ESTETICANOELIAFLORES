// Cálculo de horarios disponibles. Argentina no usa horario de verano: el desfase es fijo (-03:00).
export const TZ = "America/Argentina/Tucuman";
const OFFSET = "-03:00";

export interface Consulta {
  query: (text: string, params?: any[]) => Promise<{ rows: any[] }>;
}
export interface ConfigAgenda { intervalo_min: number; anticipacion_horas: number; dias_hacia_adelante: number }
export interface Contexto {
  cfg: ConfigAgenda;
  hoy: string;
  horarios: { dia: number; desde: string; hasta: string }[];
  bloqueos: { desde: Date; hasta: Date }[];
  turnos: { inicio: Date; fin: Date }[];
}
export type Slot = { h: string; libre: boolean };

export function hoyAR(ahora = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(ahora); // YYYY-MM-DD
}
export function sumarDias(fecha: string, n: number): string {
  const d = new Date(fecha + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function diaSemana(fecha: string): number {
  return new Date(fecha + "T00:00:00Z").getUTCDay(); // 0 = domingo
}
export function aInstante(fecha: string, hora: string): Date {
  return new Date(`${fecha}T${hora}:00${OFFSET}`);
}
const aMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const aHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const seSuperpone = (a: { inicio: Date; fin: Date }, b: { desde?: Date; hasta?: Date; inicio?: Date; fin?: Date }) => {
  const bi = (b.desde ?? b.inicio)!, bf = (b.hasta ?? b.fin)!;
  return a.inicio < bf && a.fin > bi;
};

const CFG_DEFECTO: ConfigAgenda = { intervalo_min: 30, anticipacion_horas: 2, dias_hacia_adelante: 60 };

export async function cargarContexto(db: Consulta, ahora = new Date()): Promise<Contexto> {
  const c = await db.query("select valor from config where clave = 'agenda'");
  const cfg: ConfigAgenda = { ...CFG_DEFECTO, ...(c.rows[0]?.valor ?? {}) };
  const hoy = hoyAR(ahora);
  const desde = aInstante(hoy, "00:00");
  const hasta = aInstante(sumarDias(hoy, cfg.dias_hacia_adelante + 1), "00:00");

  const [h, b, t] = await Promise.all([
    db.query(`select dia_semana as dia, to_char(hora_desde,'HH24:MI') as desde, to_char(hora_hasta,'HH24:MI') as hasta
              from horarios_atencion where activo order by dia_semana, hora_desde`),
    db.query("select desde, hasta from bloqueos where desde < $2 and hasta > $1", [desde, hasta]),
    db.query(`select inicio, fin from turnos where estado in ('pendiente','aceptado') and inicio < $2 and fin > $1`, [desde, hasta]),
  ]);
  return { cfg, hoy, horarios: h.rows, bloqueos: b.rows, turnos: t.rows };
}

export function fechasConsultables(ctx: Contexto): string[] {
  return Array.from({ length: ctx.cfg.dias_hacia_adelante + 1 }, (_, i) => sumarDias(ctx.hoy, i));
}

// Horarios de cada día para un servicio de `duracionMin`. libre=false: ya lo tomó otra clienta.
export function calcularDias(ctx: Contexto, duracionMin: number, fechas: string[], ahora = new Date()): Record<string, Slot[]> {
  const minimo = new Date(ahora.getTime() + ctx.cfg.anticipacion_horas * 3600_000);
  const out: Record<string, Slot[]> = {};
  for (const fecha of fechas) {
    const dow = diaSemana(fecha);
    const vistos = new Map<string, Slot>();
    for (const tramo of ctx.horarios.filter((x) => x.dia === dow)) {
      for (let m = aMin(tramo.desde); m + duracionMin <= aMin(tramo.hasta); m += ctx.cfg.intervalo_min) {
        const inicio = aInstante(fecha, aHHMM(m));
        const fin = new Date(inicio.getTime() + duracionMin * 60_000);
        if (inicio < minimo) continue;
        const cand = { inicio, fin };
        if (ctx.bloqueos.some((x) => seSuperpone(cand, x))) continue;
        vistos.set(aHHMM(m), { h: aHHMM(m), libre: !ctx.turnos.some((x) => seSuperpone(cand, x)) });
      }
    }
    if (vistos.size) out[fecha] = [...vistos.values()].sort((a, b) => a.h.localeCompare(b.h));
  }
  return out;
}
