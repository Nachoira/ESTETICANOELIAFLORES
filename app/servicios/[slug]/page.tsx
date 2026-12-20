import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { query } from "@/lib/db";
import { slugify } from "@/lib/slug";
import ReservarBoton from "../ReservarBoton";
import type { ServicioOpcion } from "../../turnos/tipos";

export const dynamic = "force-dynamic";

async function cargar(): Promise<ServicioOpcion[]> {
  const r = await query<ServicioOpcion>(
    `select s.id, s.nombre, s.descripcion, s.duracion_min, c.nombre as categoria
       from servicios s left join categorias c on c.id = s.categoria_id
      where s.visible order by coalesce(c.orden, 999), s.orden, s.nombre`);
  return r.rows;
}
const buscar = (lista: ServicioOpcion[], slug: string) => lista.find((s) => slugify(s.nombre) === slug);

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  try {
    const s = buscar(await cargar(), params.slug);
    if (s) return { title: s.nombre, description: (s.descripcion ?? `Reservá tu turno de ${s.nombre} online.`).slice(0, 160) };
  } catch {}
  return { title: "Servicio" };
}

export default async function ServicioPagina({ params }: { params: { slug: string } }) {
  let lista: ServicioOpcion[] = [];
  try { lista = await cargar(); } catch {
    return (
      <main className="mx-auto max-w-2xl px-5 py-16">
        <p className="rounded-lg bg-red-50 p-4 text-red-800">No pudimos cargar el servicio. Probá de nuevo en unos minutos.</p>
      </main>
    );
  }
  const s = buscar(lista, params.slug);
  if (!s) notFound();
  const parrafos = (s.descripcion ?? "").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const otros = lista.filter((x) => x.id !== s.id).slice(0, 6);

  return (
    <main className="min-h-screen pb-28 sm:pb-0">
      <header className="border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
          <a href="/" aria-label="Volver al inicio"><img src="/logo.png" alt="Noelia Flores Centro de Estética" className="h-12 w-auto" /></a>
          <Link href="/turnos" className="text-sm text-slate-600 hover:text-brand">Todos los servicios</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-8">
        <nav aria-label="Ubicación" className="mb-4 text-sm text-slate-500">
          <Link href="/turnos" className="hover:text-brand">Servicios</Link>
          {s.categoria && <> <span aria-hidden>/</span> <span>{s.categoria}</span></>}
        </nav>

        <section className="rounded-3xl bg-gradient-to-br from-mint via-white to-mint p-6 shadow-soft ring-1 ring-brand/10 sm:p-10">
          {s.categoria && <p className="text-sm font-semibold uppercase tracking-wider text-brand">{s.categoria}</p>}
          <h1 className="mt-1 font-display text-4xl font-semibold leading-tight sm:text-5xl">{s.nombre}</h1>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm text-slate-600 ring-1 ring-slate-200">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
            Duración: {s.duracion_min} minutos
          </p>
          <div className="mt-6 hidden sm:block"><ReservarBoton servicio={s} /></div>
        </section>

        <section className="mt-8">
          <h2 className="font-display text-2xl font-semibold">Sobre este servicio</h2>
          <div className="mt-3 space-y-3 text-lg leading-relaxed text-slate-700">
            {parrafos.length > 0
              ? parrafos.map((p, i) => <p key={i}>{p}</p>)
              : <p>Reservá tu turno online, elegí el día y el horario que mejor te quede y te lo confirmamos por WhatsApp. Si tenés dudas sobre este servicio, escribinos.</p>}
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-2xl font-semibold">Cómo reservar</h2>
          <ol className="mt-3 space-y-2 text-slate-700">
            <li><strong className="text-brand">1.</strong> Elegí el día y el horario disponible.</li>
            <li><strong className="text-brand">2.</strong> Dejá tu nombre y tu WhatsApp, y transferí la seña.</li>
            <li><strong className="text-brand">3.</strong> Mandanos el comprobante por WhatsApp y te confirmamos el turno.</li>
          </ol>
        </section>

        {otros.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-2xl font-semibold">Otros servicios</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {otros.map((o) => (
                <Link key={o.id} href={`/servicios/${slugify(o.nombre)}`} className="rounded-xl border border-slate-200 bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand hover:shadow-soft">
                  <span className="block font-semibold">{o.nombre}</span>
                  <span className="mt-1 block text-sm text-slate-500">{o.duracion_min} min</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <ReservarBoton servicio={s} barraFija />
    </main>
  );
}
