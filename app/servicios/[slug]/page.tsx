import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Reveal from "../../Reveal";
import { comoLlegar, datosHome } from "@/lib/home";
import Carrusel from "../../_inicio/Carrusel";
import Header from "../../_inicio/Header";
import { IcoCalendario, IcoCorazon, IcoFace, IcoFlecha, IcoInsta, IcoPin, IcoReloj, IcoWsp } from "../../_inicio/iconos";
import { seccionesHome } from "../../_inicio/menu";
import ReservarBoton from "../ReservarBoton";
import type { ServicioOpcion } from "../../turnos/tipos";

// Cada servicio se regenera una vez por minuto: no consulta la base en cada visita.
export const revalidate = 60;

const eyebrow = "text-xs font-medium uppercase tracking-[0.35em] sm:text-[13px]";
const peso = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const s = (await datosHome()).servicios.find((x) => x.slug === params.slug);
  if (!s) return { title: "Servicio" };
  return { title: s.nombre, description: (s.descripcion ?? `Reservá tu turno de ${s.nombre} online.`).slice(0, 160) };
}

export default async function ServicioPagina({ params }: { params: { slug: string } }) {
  const datos = await datosHome();
  const { servicios, promos, negocio } = datos;
  if (!servicios.some((x) => x.id !== null)) {
    return <main className="mx-auto max-w-2xl px-5 py-16"><p className="rounded-lg bg-red-50 p-4 text-red-800">No pudimos cargar el servicio. Probá de nuevo en unos minutos.</p></main>;
  }
  const s = servicios.find((x) => x.slug === params.slug);
  if (!s || s.id === null) notFound();

  const opcion: ServicioOpcion = { id: s.id, nombre: s.nombre, descripcion: s.descripcion, duracion_min: s.duracion ?? 30, categoria: s.categoria };
  const parrafos = (s.descripcion ?? "").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const otros = servicios.filter((x) => x.id !== null && x.id !== s.id);
  const promo = promos.find((p) => p.servicio === s.nombre);
  const wa = negocio.whatsapp ? `https://wa.me/${negocio.whatsapp}` : "";
  const menu = seccionesHome(datos).slice(1);

  return (
    <>
      <Header items={menu} nombre={negocio.nombre} base="/" />
      <main className="pb-24 lg:pb-0">
        {/* ───────── PORTADA DEL SERVICIO ───────── */}
        <section className="relative flex min-h-[78svh] flex-col justify-end overflow-hidden bg-[#012f33] text-white">
          <img src={s.imagen} alt="" fetchPriority="high" className="ken absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#012f33] via-[#025B61]/50 to-[#012f33]/60" />
          <div className="relative mx-auto w-full max-w-7xl px-5 pb-12 pt-32 md:px-8 md:pb-20">
            <Reveal from="up">
              <nav aria-label="Ubicación" className="text-sm text-white/75">
                <Link href="/#servicios" className="hover:text-white">Servicios</Link>
                {s.categoria && <> <span aria-hidden>/</span> <span>{s.categoria}</span></>}
              </nav>
            </Reveal>
            <Reveal from="up" delay={100}><h1 className="mt-5 max-w-4xl font-display text-[2.9rem] font-medium leading-[1] sm:text-7xl lg:text-[5.4rem]">{s.nombre}</h1></Reveal>
            <Reveal from="up" delay={200}>
              <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
                {s.categoria && <span className="rounded-full bg-white/15 px-4 py-2 uppercase tracking-[0.2em] backdrop-blur-sm">{s.categoria}</span>}
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 backdrop-blur-sm"><IcoReloj className="h-4 w-4 text-[#7fe0d8]" />{s.duracion ?? 30} minutos</span>
              </div>
            </Reveal>
            <Reveal from="up" delay={300}>
              <div className="mt-9 hidden flex-col gap-3 sm:flex sm:flex-row">
                <ReservarBoton servicio={opcion} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#12A5A0] px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] shadow-[0_18px_40px_-14px_rgba(18,165,160,.9)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0E8F8B]" />
                {wa && <a href={`${wa}?text=${encodeURIComponent(`Hola! Quisiera consultar por ${s.nombre}.`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/60 px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] transition-all hover:bg-white hover:text-brand-dark"><IcoWsp className="h-5 w-5" />Consultar</a>}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ───────── DETALLE ───────── */}
        <section className="bg-white py-16 md:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
            <div>
              <Reveal from="up"><p className={`${eyebrow} text-brand`}>Sobre este servicio</p></Reveal>
              <Reveal from="up" delay={100}>
                <div className="mt-5 space-y-5 text-lg leading-relaxed text-slate-600 md:text-xl">
                  {parrafos.length > 0
                    ? parrafos.map((p, i) => <p key={i} className={i === 0 ? "font-display text-3xl leading-snug text-ink md:text-4xl" : ""}>{p}</p>)
                    : <p>Reservá tu turno online, elegí el día y el horario que mejor te quede y te lo confirmamos por WhatsApp. Si tenés dudas sobre este servicio, escribinos.</p>}
                </div>
              </Reveal>

              <Reveal from="up" delay={150}>
                <h2 className="mt-14 font-display text-4xl font-medium text-ink md:text-5xl">Cómo es tu turno</h2>
                <ol className="mt-8 grid gap-6 sm:grid-cols-3">
                  {[[IcoCalendario, "Elegís día y horario", "Ves los horarios libres y reservás el que te quede cómodo."], [IcoWsp, "Mandás el comprobante", "Transferís la seña y nos enviás la foto por WhatsApp."], [IcoCorazon, "Te esperamos", "Te confirmamos el turno y te atendemos con tiempo y dedicación."]].map(([I, t, d], i) => {
                    const Ico = I as typeof IcoCalendario;
                    return (
                      <li key={i} className="rounded-[1.5rem] bg-[#f3fafa] p-6">
                        <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-brand shadow-soft"><Ico className="h-6 w-6" /></span>
                        <p className="mt-4 font-display text-2xl font-medium leading-tight text-ink"><span className="mr-2 text-[#12A5A0]">{i + 1}.</span>{t as string}</p>
                        <p className="mt-2 text-sm text-slate-600">{d as string}</p>
                      </li>
                    );
                  })}
                </ol>
              </Reveal>
            </div>

            {/* Tarjeta de reserva: en escritorio acompaña al scrollear */}
            <aside>
              <Reveal from="up" delay={150}>
                <div className="rounded-[1.75rem] bg-gradient-to-br from-[#012f33] to-[#03757D] p-7 text-white shadow-lift lg:sticky lg:top-28">
                  <p className={`${eyebrow} text-[#7fe0d8]`}>Reservá online</p>
                  <h2 className="mt-3 font-display text-4xl font-medium leading-tight">{s.nombre}</h2>
                  <ul className="mt-6 space-y-3 text-white/85">
                    <li className="flex items-center gap-3"><IcoReloj className="h-5 w-5 text-[#7fe0d8]" />{s.duracion ?? 30} minutos</li>
                    <li className="flex items-center gap-3"><IcoWsp className="h-5 w-5 text-[#7fe0d8]" />Confirmación por WhatsApp</li>
                    {negocio.horarios && <li className="flex items-start gap-3"><IcoCalendario className="mt-0.5 h-5 w-5 shrink-0 text-[#7fe0d8]" />{negocio.horarios}</li>}
                  </ul>
                  {promo && (
                    <div className="mt-6 rounded-2xl bg-white/10 p-4">
                      <p className="text-xs uppercase tracking-[0.25em] text-[#7fe0d8]">Promo vigente</p>
                      <p className="mt-1 font-display text-2xl">{promo.titulo}{promo.precio ? ` · ${peso(promo.precio)}` : ""}</p>
                      {promo.descripcion && <p className="mt-1 text-sm text-white/75">{promo.descripcion}</p>}
                    </div>
                  )}
                  <div className="mt-7 hidden lg:block">
                    <ReservarBoton servicio={opcion} className="w-full rounded-full bg-white px-8 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-brand-dark transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#12A5A0] hover:text-white" />
                  </div>
                  {negocio.direccion && <a href={comoLlegar(negocio)} target="_blank" rel="noreferrer" className="mt-4 flex items-center gap-2 text-sm text-white/75 hover:text-white"><IcoPin className="h-4 w-4" />{negocio.direccion}</a>}
                </div>
              </Reveal>
            </aside>
          </div>
        </section>

        {/* ───────── OTROS SERVICIOS ───────── */}
        {otros.length > 0 && (
          <section className="bg-[#f3fafa] py-16 md:py-24">
            <div className="mx-auto max-w-7xl px-5 md:px-8">
              <Reveal from="up"><p className={`${eyebrow} text-brand`}>Seguí explorando</p></Reveal>
              <Reveal from="up" delay={100}><h2 className="mt-4 font-display text-[2.6rem] font-medium leading-[1.05] text-ink sm:text-6xl">Otros servicios</h2></Reveal>
            </div>
            <div className="mx-auto mt-8 max-w-[1500px]">
              <Carrusel>
                {otros.map((o) => (
                  <Link key={o.id} href={`/servicios/${o.slug}`} className="group relative block h-[380px] w-[76vw] max-w-[320px] shrink-0 overflow-hidden rounded-[1.75rem] bg-[#012f33] shadow-soft sm:w-[300px]">
                    <img src={o.imagen} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#012f33] via-[#012f33]/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      {o.categoria && <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#7fe0d8]">{o.categoria}</p>}
                      <h3 className="mt-2 font-display text-[1.9rem] font-medium leading-[1.05]">{o.nombre}</h3>
                      <p className="mt-3 flex items-center gap-2 text-sm text-white/80">{o.duracion} min <IcoFlecha className="ml-auto h-5 w-5 transition-transform group-hover:translate-x-1" /></p>
                    </div>
                  </Link>
                ))}
              </Carrusel>
            </div>
          </section>
        )}

        {/* ───────── CIERRE ───────── */}
        <section className="bg-gradient-to-br from-[#012f33] via-[#025B61] to-[#03757D] py-20 text-center text-white">
          <div className="mx-auto max-w-3xl px-5">
            <h2 className="font-display text-[2.6rem] font-medium leading-[1.05] sm:text-6xl">¿Lista para tu turno?</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-white/80">Reservá online en minutos o escribinos por WhatsApp.</p>
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
              <Link href="/turnos" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-brand-dark transition-all hover:-translate-y-0.5 hover:bg-[#12A5A0] hover:text-white">Ver todos los turnos <IcoFlecha className="h-4 w-4" /></Link>
              {wa && <a href={`${wa}?text=${encodeURIComponent("Hola! Quisiera consultar por un turno.")}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] transition-all hover:-translate-y-0.5 hover:bg-[#1fb957]"><IcoWsp className="h-5 w-5" />Escribinos</a>}
            </div>
            {(negocio.instagram || negocio.facebook) && (
              <div className="mt-8 flex justify-center gap-3">
                {negocio.instagram && <a href={negocio.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid h-12 w-12 place-items-center rounded-full border border-white/40 transition hover:bg-white hover:text-brand-dark"><IcoInsta className="h-6 w-6" /></a>}
                {negocio.facebook && <a href={negocio.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid h-12 w-12 place-items-center rounded-full border border-white/40 transition hover:bg-white hover:text-brand-dark"><IcoFace className="h-6 w-6" /></a>}
              </div>
            )}
          </div>
        </section>
        <footer className="bg-[#012f33] text-white/70">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-sm sm:flex-row sm:items-center sm:justify-between md:px-8">
            <p>© {new Date().getFullYear()} {negocio.nombre}</p>
            <Link href="/" className="hover:text-white">Volver al inicio</Link>
          </div>
        </footer>
      </main>
      <ReservarBoton servicio={opcion} barraFija className="w-full rounded-full bg-[#12A5A0] px-6 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-white shadow-soft" />
    </>
  );
}
