"use client";
import { useEffect, useMemo, useState } from "react";

import type { ServicioOpcion } from "./tipos";
type Slot = { h: string; libre: boolean };
type Dias = Record<string, Slot[]>;
type Confirmacion = {
  turno: { id: number; servicio: string; fechaLarga: string; hora: string };
  mensaje: string;
  whatsappUrl: string | null;
  transferencia: { alias?: string; cbu?: string; titular?: string; sena_monto?: number | null };
};
type Paso = "horario" | "datos" | "listo";

const CLAVE = "estetica_clienta";
const fmt = (f: string, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-AR", { ...o, timeZone: "UTC" }).format(new Date(f + "T12:00:00Z")).replace(".", "");
const btnPrincipal =
  "w-full rounded-xl bg-brand px-5 py-3.5 text-base font-semibold text-white shadow-soft transition-all duration-300 hover:bg-brand-dark hover:shadow-lift active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none";

function Copiar({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 1800); } catch {} }}
      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand ring-1 ring-brand/30 transition hover:bg-brand hover:text-white">
      {ok ? "¡Copiado!" : "Copiar"}
    </button>
  );
}

export default function ReservaSheet({ servicio, onClose }: { servicio: ServicioOpcion; onClose: () => void }) {
  const [paso, setPaso] = useState<Paso>("horario");
  const [dias, setDias] = useState<Dias | null>(null);
  const [cargando, setCargando] = useState(false);
  const [fecha, setFecha] = useState<string | null>(null);
  const [hora, setHora] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [recordar, setRecordar] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<Confirmacion | null>(null);

  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
      if (g?.nombre) setNombre(String(g.nombre));
      if (g?.telefono) setTelefono(String(g.telefono));
    } catch {}
  }, []);

  // Con la ventana abierta no se mueve la página de atrás, y Esc la cierra.
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", esc);
    cargarDias(servicio);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cargarDias(s: ServicioOpcion) {
    setCargando(true); setDias(null);
    try {
      const r = await fetch(`/api/turnos/disponibilidad?servicio=${s.id}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setDias(j.dias);
      // Ya queda elegido el primer día con lugar, para ahorrar un toque.
      const primero = Object.keys(j.dias as Dias).find((f) => (j.dias as Dias)[f].some((x) => x.libre));
      setFecha((actual) => (actual && (j.dias as Dias)[actual]?.some((x) => x.libre) ? actual : primero ?? null));
    } catch {
      setError("No pudimos consultar los horarios. Probá de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  function cerrar() { onClose(); }

  const fechas = useMemo(() => Object.keys(dias ?? {}), [dias]);
  const slots = fecha && dias ? dias[fecha] ?? [] : [];

  async function reservar(e: React.FormEvent) {
    e.preventDefault();
    if (!servicio || !fecha || !hora) return;
    setEnviando(true); setError(null);
    try {
      const r = await fetch("/api/turnos", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ servicioId: servicio.id, fecha, hora, nombre, telefono }),
      });
      const j = await r.json();
      if (!r.ok) {
        setError(j.error ?? "No se pudo reservar el turno.");
        // Si el horario se ocupó mientras tanto, se vuelve a elegir con los horarios actualizados.
        if (r.status === 409 || (r.status === 400 && /horario|fecha/i.test(j.error ?? ""))) { setHora(null); setPaso("horario"); cargarDias(servicio); }
        return;
      }
      try { if (recordar) localStorage.setItem(CLAVE, JSON.stringify({ nombre, telefono })); else localStorage.removeItem(CLAVE); } catch {}
      setListo(j); setPaso("listo");
    } catch {
      setError("No hay conexión. Probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  const resumen = fecha && hora ? `${fmt(fecha, { weekday: "long", day: "numeric", month: "long" })} · ${hora} hs` : null;
  const t = listo?.transferencia;
  const PASOS: [Paso, string][] = [["horario", "Día y hora"], ["datos", "Tus datos"], ["listo", "Seña"]];

  return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={cerrar}>
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-reserva" onClick={(e) => e.stopPropagation()}
            className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-3xl"
            style={{ animation: "fadeUp .3s ease-out" }}>
            {/* Cabecera fija */}
            <div className="border-b border-slate-100 px-5 pb-3 pt-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="titulo-reserva" className="font-display text-2xl font-semibold leading-tight">{servicio.nombre}</h2>
                  <p className="text-sm text-slate-500">{servicio.duracion_min} min</p>
                </div>
                <button type="button" onClick={cerrar} aria-label="Cerrar" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              </div>
              <ol className="mt-3 flex gap-2" aria-label="Pasos">
                {PASOS.map(([k, t2], i) => {
                  const idx = PASOS.findIndex(([x]) => x === paso);
                  return (
                    <li key={k} className="flex-1">
                      <div className={`h-1.5 rounded-full transition-colors ${i <= idx ? "bg-brand" : "bg-slate-200"}`} />
                      <span className={`mt-1 block text-[11px] font-medium ${i === idx ? "text-brand" : "text-slate-400"}`}>{i + 1}. {t2}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Contenido que se desplaza dentro de la ventana */}
            <form id="form-reserva" onSubmit={reservar} className="flex-1 overflow-y-auto px-5 py-5">
              {paso === "horario" && (
                <div className="space-y-5">
                  {cargando && <p className="text-slate-500">Buscando horarios…</p>}
                  {dias && fechas.length === 0 && <p className="rounded-lg bg-slate-100 p-4 text-slate-700">No hay horarios disponibles por ahora. Escribinos por WhatsApp.</p>}
                  {fechas.length > 0 && (
                    <>
                      <div>
                        <p className="mb-2 text-sm font-semibold">Elegí el día</p>
                        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2">
                          {fechas.map((f) => {
                            const libres = dias![f].some((x) => x.libre);
                            return (
                              <button type="button" key={f} disabled={!libres} onClick={() => { setFecha(f); setHora(null); }} aria-pressed={fecha === f}
                                className={`shrink-0 rounded-xl border px-4 py-2 text-center transition-all duration-300 ${fecha === f ? "border-brand bg-brand text-white shadow-soft" : "border-slate-200 bg-white hover:border-brand"} disabled:cursor-not-allowed disabled:opacity-40`}>
                                <span className="block text-xs uppercase">{fmt(f, { weekday: "short" })}</span>
                                <span className="block text-xl font-semibold">{fmt(f, { day: "numeric" })}</span>
                                <span className="block text-xs">{fmt(f, { month: "short" })}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      {fecha && (
                        <div>
                          <p className="mb-2 text-sm font-semibold">Elegí el horario <span className="font-normal text-slate-400">· los tachados ya están tomados</span></p>
                          <div className="grid grid-cols-4 gap-2">
                            {slots.map((s) => (
                              <button type="button" key={s.h} disabled={!s.libre} onClick={() => setHora(s.h)} aria-pressed={hora === s.h} title={s.libre ? undefined : "Horario ocupado"}
                                className={`rounded-lg border py-2.5 text-base transition-all duration-300 ${hora === s.h ? "border-brand bg-brand text-white shadow-soft" : "border-slate-200 bg-white hover:border-brand"} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:line-through disabled:hover:border-slate-200`}>
                                {s.h}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
                </div>
              )}

              {paso === "datos" && (
                <div className="space-y-4">
                  <p className="rounded-xl bg-mint p-3 text-sm text-slate-700"><strong>{servicio.nombre}</strong><br />{resumen}</p>
                  <label className="block">
                    <span className="text-sm font-medium">Nombre y apellido</span>
                    <input value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={2} maxLength={80} autoComplete="name"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-brand" />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium">WhatsApp</span>
                    <input value={telefono} onChange={(e) => setTelefono(e.target.value)} required type="tel" inputMode="tel" autoComplete="tel" placeholder="3811234567"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-brand" />
                    <span className="mt-1 block text-xs text-slate-500">Con código de área, sin 0 ni 15.</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />
                    Recordar mis datos en este dispositivo
                  </label>
                  <p className="rounded-xl border border-brand/20 bg-white p-3 text-sm text-slate-600">
                    <strong className="text-brand">Qué sigue:</strong> al solicitar el turno te mostramos los datos para transferir la seña. Después enviás el comprobante por WhatsApp.
                  </p>
                  {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
                </div>
              )}

              {paso === "listo" && listo && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-brand/30 bg-mint p-3">
                    <p className="font-display text-xl font-semibold">¡Turno solicitado!</p>
                    <p className="mt-0.5 text-sm text-slate-700">{listo.turno.fechaLarga} a las {listo.turno.hora}. Queda <strong>pendiente de confirmación</strong>; el horario ya está reservado para vos.</p>
                  </div>
                  <div>
                    <p className="mb-2 font-semibold">Transferí la seña</p>
                    {t && (t.alias || t.cbu) ? (
                      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                        {t.sena_monto ? <p className="text-base">Seña: <strong>${Number(t.sena_monto).toLocaleString("es-AR")}</strong></p> : null}
                        {t.alias && <div className="flex items-center justify-between gap-2"><p>Alias: <strong>{t.alias}</strong></p><Copiar texto={t.alias} /></div>}
                        {t.cbu && <div className="flex items-center justify-between gap-2"><p className="break-all">CBU: <strong>{t.cbu}</strong></p><Copiar texto={t.cbu} /></div>}
                        {t.titular && <p>Titular: <strong>{t.titular}</strong></p>}
                      </div>
                    ) : <p className="text-sm text-slate-600">Te pasamos los datos por WhatsApp.</p>}
                  </div>
                  {!listo.whatsappUrl && (
                    <div>
                      <p className="mb-2 text-sm text-slate-600">Copiá este mensaje y enviáselo al centro por WhatsApp:</p>
                      <textarea readOnly value={listo.mensaje} className="h-28 w-full rounded-lg border border-slate-300 p-3 text-sm" />
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Botones siempre a la vista, sin tener que bajar */}
            <div className="border-t border-slate-100 bg-white px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {paso === "horario" && (
                <>
                  {resumen && <p className="mb-2 text-center text-sm text-slate-600">{resumen}</p>}
                  <button type="button" disabled={!hora} onClick={() => { setError(null); setPaso("datos"); }} className={btnPrincipal}>{hora ? "Continuar" : "Elegí un horario"}</button>
                </>
              )}
              {paso === "datos" && (
                <div className="flex gap-3">
                  <button type="button" onClick={() => { setError(null); setPaso("horario"); }} className="rounded-xl border border-slate-300 px-5 py-3.5 font-semibold text-slate-700 hover:bg-slate-50">Volver</button>
                  <button type="submit" form="form-reserva" disabled={enviando} className={btnPrincipal}>{enviando ? "Reservando…" : "Solicitar turno"}</button>
                </div>
              )}
              {paso === "listo" && listo && (
                <div className="space-y-2">
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-snug text-amber-900 ring-1 ring-amber-200">
                    <strong>Último paso:</strong> mandá el mensaje por WhatsApp y <strong>adjuntá la foto del comprobante</strong> de la transferencia en el chat. Con eso confirmamos tu turno.
                  </p>
                  {listo.whatsappUrl && (
                    <a href={listo.whatsappUrl} target="_blank" rel="noopener noreferrer"
                      className="block w-full rounded-xl bg-[#25D366] px-5 py-3.5 text-center text-base font-semibold text-white shadow-soft transition hover:bg-[#1fb957] hover:shadow-lift">
                      Enviar por WhatsApp
                    </a>
                  )}
                  <button type="button" onClick={cerrar} className="w-full py-1 text-sm text-slate-500 hover:text-brand">Cerrar</button>
                </div>
              )}
            </div>
          </div>
        </div>
  );
}
