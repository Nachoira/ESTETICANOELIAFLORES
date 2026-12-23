import Link from "next/link";
import Reveal from "./Reveal";
import { comoLlegar, datosHome, mapaSrc, type ServicioWeb } from "@/lib/home";
import { site } from "@/lib/site";
import Carrusel from "./_inicio/Carrusel";
import Header from "./_inicio/Header";
import { Estrellas } from "./_inicio/Estrellas";
import { IcoAbajo, IcoCalendario, IcoCorazon, IcoFace, IcoFlecha, IcoInsta, IcoPin, IcoReloj, IcoWsp } from "./_inicio/iconos";
import { seccionesHome } from "./_inicio/menu";
import Puntos from "./_inicio/Puntos";
import ReservarMini from "./_inicio/ReservarMini";

// La home se genera una vez por minuto: no consulta la base en cada visita.
export const revalidate = 60;

const peso = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");
const eyebrow = "text-xs font-medium uppercase tracking-[0.35em] sm:text-[13px]";
const h2 = "font-display text-[2.6rem] font-medium leading-[1.05] sm:text-6xl lg:text-7xl";
const opcion = (s: ServicioWeb) => ({ id: s.id!, nombre: s.nombre, descripcion: s.descripcion, duracion_min: s.duracion ?? 30, categoria: s.categoria });

export default async function Home() {
  const datos = await datosHome();
  const { servicios, promos, negocio, categorias } = datos;
  const wa = negocio.whatsapp ? `https://wa.me/${negocio.whatsapp}` : "";
  const resumen = categorias.length ? categorias.slice(0, 4).join(" · ") : "Depilación · Cejas y pestañas · Masoterapia";

  const { resenas } = datos;
  const secciones = seccionesHome(datos);
  const menu = secciones.slice(1);

  return (
    <>
      <Header items={menu} nombre={site.nombre} />
      <Puntos items={secciones} />

      <main>
        {/* ───────── PORTADA ───────── */}
        <section id="inicio" className="snap-sec relative flex flex-col overflow-hidden bg-[#012f33] text-white">
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/web/hero-900.jpg" />
            <img src={site.heroImage} alt="Tratamiento facial en cabina" fetchPriority="high" className="ken absolute inset-0 h-full w-full object-cover object-[72%_50%] md:object-center" />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#012f33]/95 via-[#025B61]/45 to-[#012f33]/55 md:bg-gradient-to-r md:from-[#012f33]/92 md:via-[#025B61]/55 md:to-[#025B61]/10" />

          <div className="relative mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-8 pt-28 text-center md:justify-center md:px-8 md:pb-24 md:text-left">
            <div className="max-w-3xl">
              <Reveal from="up"><p className={`${eyebrow} text-[#7fe0d8]`}>Centro de estética</p></Reveal>
              <Reveal from="up" delay={120}>
                <h1 className="mt-5 font-display text-[2.9rem] font-medium leading-[0.98] sm:text-7xl lg:text-[5.6rem]">Tu momento de cuidado y bienestar</h1>
              </Reveal>
              <Reveal from="up" delay={240}><p className="mx-auto mt-6 max-w-xl text-base text-white/85 sm:text-lg md:mx-0">{resumen}. Elegí tu servicio, el día y el horario, y reservá online en minutos.</p></Reveal>
              <Reveal from="up" delay={360}>
                <div className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center md:justify-start">
                  <Link href="/turnos" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#12A5A0] px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] shadow-[0_18px_40px_-14px_rgba(18,165,160,.9)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0E8F8B]">Reservar turno <IcoFlecha className="h-4 w-4" /></Link>
                  <a href="#servicios" className="inline-flex items-center justify-center rounded-full border border-white/60 px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white hover:text-brand-dark">Ver servicios</a>
                </div>
              </Reveal>
            </div>
          </div>

          <div className="relative border-t border-white/20 bg-black/10 backdrop-blur-sm">
            <ul className="mx-auto grid max-w-7xl grid-cols-1 gap-y-3 px-5 py-4 text-sm text-white/90 sm:grid-cols-3 md:px-8">
              {[[IcoCalendario, "Reservá online, a cualquier hora"], [IcoWsp, "Confirmación por WhatsApp"], [IcoCorazon, "Atención personalizada"]].map(([I, t], i) => {
                const Ico = I as typeof IcoCalendario;
                return <li key={i} className="hidden items-center justify-center gap-3 sm:flex md:justify-start first:flex"><Ico className="h-5 w-5 text-[#7fe0d8]" />{t as string}</li>;
              })}
            </ul>
            <a href="#servicios" aria-label="Bajar" className="absolute -top-14 left-1/2 hidden -translate-x-1/2 animate-bounce text-white/80 md:block"><IcoAbajo className="h-7 w-7" /></a>
          </div>
        </section>

        {/* ───────── SERVICIOS ───────── */}
        <section id="servicios" className="snap-sec flex flex-col justify-center bg-[#f3fafa] pb-12 pt-28 md:pt-32">
          <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
            <Reveal from="up"><p className={`${eyebrow} text-brand`}>Servicios</p></Reveal>
            <Reveal from="up" delay={100}><h2 className={`${h2} mt-4 max-w-5xl text-ink`}>Cuidado a la medida de tu piel</h2></Reveal>
          </div>
          <div className="mx-auto mt-8 w-full max-w-[1500px]">
            <Carrusel>
              {servicios.map((s) => (
                <article key={s.nombre} className="group relative h-[min(50svh,453px)] w-[76vw] max-w-[340px] shrink-0 overflow-hidden rounded-[1.75rem] bg-[#012f33] shadow-soft sm:w-[320px] lg:w-[340px]">
                  <img src={s.imagen} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#012f33] via-[#012f33]/35 to-transparent" />
                  {s.slug && <Link href={`/servicios/${s.slug}`} aria-label={`Ver ${s.nombre}`} className="absolute inset-0 z-10" />}
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                    {s.categoria && <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#7fe0d8]">{s.categoria}</p>}
                    <h3 className="mt-2 font-display text-[2rem] font-medium leading-[1.05]">{s.nombre}</h3>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-sm text-white/75">{s.duracion ? `${s.duracion} min` : ""}</span>
                      {s.id !== null
                        ? <ReservarMini servicio={opcion(s)} className="relative z-20 rounded-full bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark transition hover:bg-[#12A5A0] hover:text-white">Reservar</ReservarMini>
                        : <Link href="/turnos" className="relative z-20 rounded-full bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark">Reservar</Link>}
                    </div>
                  </div>
                </article>
              ))}
            </Carrusel>
          </div>
        </section>

        {/* ───────── PROMOS (solo si hay vigentes) ───────── */}
        {promos.length > 0 && (
          <section id="promos" className="snap-sec flex flex-col justify-center bg-gradient-to-br from-[#012f33] to-[#025B61] pb-12 pt-28 text-white md:pt-32">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-5 md:px-8">
              <Reveal from="up"><p className={`${eyebrow} text-[#7fe0d8]`}>Promociones</p></Reveal>
              <Reveal from="up" delay={100}><h2 className={`${h2} max-w-3xl`}>Beneficios para vos</h2></Reveal>
            </div>
            <div className="mx-auto mt-8 w-full max-w-[1500px]">
              <Carrusel claro>
                {promos.map((p) => {
                  const s = servicios.find((x) => x.id !== null && x.nombre === p.servicio);
                  const vence = p.hasta ? p.hasta.split("-").reverse().join("/") : null;
                  return (
                    <article key={p.id} className="group relative flex h-[min(54svh,480px)] w-[84vw] max-w-[400px] shrink-0 flex-col justify-end overflow-hidden rounded-[1.75rem] bg-[#012f33] p-7 shadow-lift sm:w-[380px]">
                      <img src={s?.imagen ?? "/images/web/rostro.jpg"} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-[1200ms] group-hover:scale-110" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#012f33] via-[#012f33]/70 to-[#012f33]/10" />
                      <span className="absolute left-6 top-6 rounded-full bg-[#12A5A0] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.25em]">Promo</span>
                      <div className="relative">
                        <h3 className="font-display text-[2.2rem] font-medium leading-[1.05]">{p.titulo}</h3>
                        {p.descripcion && <p className="mt-2 line-clamp-3 whitespace-pre-line text-white/80">{p.descripcion}</p>}
                        <div className="mt-5 flex items-end justify-between gap-3">
                          <div>
                            {p.precio ? <p className="font-display text-5xl font-medium leading-none text-[#7fe0d8]">{peso(p.precio)}</p> : null}
                            {vence && <p className="mt-2 text-sm text-white/70">Hasta el {vence}</p>}
                          </div>
                          {s
                            ? <ReservarMini servicio={opcion(s)} className="shrink-0 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark transition hover:bg-[#12A5A0] hover:text-white">Aprovechar</ReservarMini>
                            : <Link href="/turnos" className="shrink-0 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark transition hover:bg-[#12A5A0] hover:text-white">Reservar</Link>}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </Carrusel>
            </div>
          </section>
        )}

        {/* ───────── NOELIA ───────── */}
        <section id="noelia" className="snap-sec flex items-center overflow-hidden bg-white py-24 pt-28">
          <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <Reveal from="left">
              <div className="relative mx-auto w-full max-w-[420px]">
                <div aria-hidden className="absolute -right-4 -top-4 h-full w-full rounded-t-[999px] rounded-b-[2rem] border border-[#12A5A0]/40 sm:-right-6 sm:-top-6" />
                <div className="relative aspect-[4/5] max-h-[62svh] w-full overflow-hidden rounded-t-[999px] rounded-b-[2rem] bg-gradient-to-br from-[#012f33] via-[#025B61] to-[#03757D] shadow-lift sm:max-h-none">
                  {negocio.foto
                    ? <img src={negocio.foto} alt="Noelia Flores" loading="lazy" className="h-full w-full object-cover" />
                    : <div className="grid h-full place-items-center"><img src="/logo.png" alt="Noelia Flores" className="w-44 brightness-0 invert sm:w-56" /></div>}
                </div>
              </div>
            </Reveal>
            <div>
              <Reveal from="up"><p className={`${eyebrow} text-brand`}>{negocio.cargo || "Conocé a quien te cuida"}</p></Reveal>
              <Reveal from="up" delay={100}><h2 className={`${h2} mt-4 text-ink`}>Hola, soy Noelia</h2></Reveal>
              <Reveal from="up" delay={200}>
                <p className="mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed text-slate-600">
                  {negocio.presentacion || "Te recibo en mi centro para cuidar tu piel y tu bienestar, con atención personalizada y tiempo para cada tratamiento."}
                </p>
              </Reveal>
              <Reveal from="up" delay={300}>
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <Link href="/turnos" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-white transition-all hover:-translate-y-0.5 hover:bg-brand-dark">Reservar turno <IcoFlecha className="h-4 w-4" /></Link>
                  {wa && <a href={`${wa}?text=${encodeURIComponent("Hola Noelia! Quisiera hacerte una consulta.")}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-brand/40 px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-brand transition-all hover:bg-brand hover:text-white"><IcoWsp className="h-5 w-5" />Consultar</a>}
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ───────── NOSOTROS ───────── */}
        <section id="nosotros" className="snap-sec flex items-center bg-[#f3fafa] py-24">
          <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 md:px-8 lg:grid-cols-2 lg:gap-20">
            <Reveal from="left">
              <div className="grid h-[420px] grid-cols-2 grid-rows-2 gap-3 sm:h-[520px] md:gap-4">
                <img src="/images/web/manos.jpg" alt="Manos descansando sobre un lino" loading="lazy" className="col-span-1 row-span-2 h-full w-full rounded-[1.75rem] object-cover" />
                <img src="/images/web/espacio-1.jpg" alt="Interior del centro" loading="lazy" className="h-full w-full rounded-[1.75rem] object-cover" />
                <img src="/images/web/masaje.jpg" alt="Ambiente tranquilo" loading="lazy" className="h-full w-full rounded-[1.75rem] object-cover" />
              </div>
            </Reveal>
            <div>
              <Reveal from="up"><p className={`${eyebrow} text-brand`}>Nosotros</p></Reveal>
              <Reveal from="up" delay={100}><h2 className={`${h2} mt-4 text-ink`}>Un espacio pensado para tu bienestar</h2></Reveal>
              <Reveal from="up" delay={200}>
                <p className="mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed text-slate-600">
                  {negocio.sobre || "Un lugar tranquilo donde cada tratamiento se adapta a vos. Elegí tu servicio, reservá tu horario online y recibí la confirmación por WhatsApp."}
                </p>
              </Reveal>
              <Reveal from="up" delay={300}>
                <ul className="mt-9 grid gap-5 sm:grid-cols-3">
                  {[[IcoCorazon, "Atención personalizada"], [IcoCalendario, "Reserva online simple"], [IcoWsp, "Confirmación por WhatsApp"]].map(([I, t], i) => {
                    const Ico = I as typeof IcoCorazon;
                    return <li key={i} className="flex items-center gap-3 sm:flex-col sm:items-start"><span className="grid h-12 w-12 place-items-center rounded-full bg-[#E8F5F4] text-brand"><Ico className="h-6 w-6" /></span><span className="font-medium text-ink">{t as string}</span></li>;
                  })}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ───────── RESEÑAS (solo si hay cargadas) ───────── */}
        {resenas.length > 0 && (() => {
          const prom = resenas.reduce((a, r) => a + r.estrellas, 0) / resenas.length;
          return (
            <section id="resenas" className="snap-sec flex flex-col justify-center bg-white pb-12 pt-28 md:pt-32">
              <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 md:flex-row md:items-end md:justify-between md:px-8">
                <div>
                  <Reveal from="up"><p className={`${eyebrow} text-brand`}>Reseñas</p></Reveal>
                  <Reveal from="up" delay={100}><h2 className={`${h2} mt-4 text-ink`}>Lo que dicen nuestras clientas</h2></Reveal>
                </div>
                <Reveal from="up" delay={200}>
                  <div className="flex items-center gap-4">
                    <span className="font-display text-6xl font-medium leading-none text-ink">{prom.toFixed(1).replace(".", ",")}</span>
                    <div><Estrellas n={Math.round(prom)} className="text-xl" /><p className="mt-1 text-sm text-slate-500">{resenas.length} {resenas.length === 1 ? "opinión" : "opiniones"}</p></div>
                  </div>
                </Reveal>
              </div>
              <div className="mx-auto mt-8 w-full max-w-[1500px]">
                <Carrusel>
                  {resenas.map((r) => (
                    <figure key={r.id} className="relative flex w-[84vw] max-w-[420px] shrink-0 flex-col rounded-[1.75rem] bg-[#f3fafa] p-7 sm:w-[400px]">
                      <span aria-hidden className="font-display text-7xl leading-none text-[#12A5A0]/50">“</span>
                      <Estrellas n={r.estrellas} className="text-lg" />
                      <blockquote className="mt-3 flex-1 text-[1.05rem] leading-relaxed text-slate-700">{r.texto}</blockquote>
                      <figcaption className="mt-6 flex items-center gap-3 border-t border-brand/10 pt-4">
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-sm font-semibold text-white">{r.nombre.trim().slice(0, 1).toUpperCase()}</span>
                        <span><span className="block font-semibold text-ink">{r.nombre}</span>{r.servicio && <span className="block text-sm text-slate-500">{r.servicio}</span>}</span>
                      </figcaption>
                    </figure>
                  ))}
                </Carrusel>
              </div>
              {negocio.resenasUrl && (
                <div className="mx-auto mt-4 w-full max-w-7xl px-5 md:px-8">
                  <a href={negocio.resenasUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-brand/40 px-8 py-3.5 text-sm font-semibold uppercase tracking-[0.16em] text-brand transition-all hover:bg-brand hover:text-white">Dejá tu opinión <IcoFlecha className="h-4 w-4" /></a>
                </div>
              )}
            </section>
          );
        })()}

        {/* ───────── CÓMO RESERVAR ───────── */}
        <section id="reservar" className="snap-sec flex items-center bg-gradient-to-br from-[#012f33] via-[#025B61] to-[#03757D] py-24 text-white">
          <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
            <Reveal from="up"><p className={`${eyebrow} text-[#7fe0d8]`}>Cómo reservar</p></Reveal>
            <Reveal from="up" delay={100}><h2 className={`${h2} mt-4 max-w-3xl`}>Tu turno en tres pasos</h2></Reveal>
            <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              {[["Elegí tu servicio", "Mirá los tratamientos y elegí el que necesitás."], ["Elegí día y horario", "Ves en el momento los horarios libres y reservás el que te quede cómodo."], ["Confirmá por WhatsApp", "Te armamos el mensaje con tus datos. Enviás el comprobante de la seña y listo."]].map(([t, d], i) => (
                <Reveal key={t} from="up" delay={i * 140}>
                  <li className="border-t border-white/25 pt-6">
                    <span className="font-display text-7xl font-medium text-[#7fe0d8]/80">0{i + 1}</span>
                    <h3 className="mt-3 font-display text-3xl font-medium">{t}</h3>
                    <p className="mt-2 max-w-xs text-white/75">{d}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
            <Reveal from="up" delay={300}>
              <Link href="/turnos" className="mt-14 inline-flex items-center gap-2 rounded-full bg-white px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-brand-dark shadow-lift transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#12A5A0] hover:text-white">Reservar turno <IcoFlecha className="h-4 w-4" /></Link>
            </Reveal>
          </div>
        </section>

        {/* ───────── UBICACIÓN ───────── */}
        {(negocio.direccion || negocio.mapa) && (
          <section id="ubicacion" className="snap-sec flex items-center bg-[#f3fafa] py-24 pt-28">
            <div className="mx-auto grid w-full max-w-7xl items-stretch gap-8 px-5 md:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
              <div className="flex flex-col justify-center">
                <Reveal from="up"><p className={`${eyebrow} text-brand`}>Ubicación</p></Reveal>
                <Reveal from="up" delay={100}><h2 className={`${h2} mt-4 text-ink`}>Dónde encontrarnos</h2></Reveal>
                <Reveal from="up" delay={200}>
                  <ul className="mt-8 space-y-5 text-lg text-slate-700">
                    {negocio.direccion && <li className="flex items-start gap-4"><IcoPin className="mt-1 h-6 w-6 shrink-0 text-brand" />{negocio.direccion}</li>}
                    {negocio.horarios && <li className="flex items-start gap-4"><IcoReloj className="mt-1 h-6 w-6 shrink-0 text-brand" />{negocio.horarios}</li>}
                  </ul>
                  <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                    <a href={comoLlegar(negocio)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-9 py-4 text-sm font-semibold uppercase tracking-[0.16em] text-white transition-all hover:-translate-y-0.5 hover:bg-brand-dark"><IcoPin className="h-5 w-5" />Cómo llegar</a>
                    {wa && <a href={`${wa}?text=${encodeURIComponent("Hola! Quisiera consultar por un turno.")}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-brand/40 px-9 py-4 text-sm font-semibold uppercase tracking-[0.16em] text-brand transition-all hover:bg-brand hover:text-white"><IcoWsp className="h-5 w-5" />WhatsApp</a>}
                  </div>
                </Reveal>
              </div>
              <Reveal from="up" delay={150}>
                <iframe src={mapaSrc(negocio)} title="Mapa de ubicación" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-[340px] w-full rounded-[1.75rem] border-0 shadow-lift sm:h-[460px] lg:h-[min(62svh,540px)]" />
              </Reveal>
            </div>
          </section>
        )}

        {/* ───────── CONTACTO ───────── */}
        <section id="contacto" className="snap-sec flex flex-col bg-gradient-to-br from-[#012f33] via-[#025B61] to-[#03757D] text-white">
          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-24 text-center md:px-8">
            <Reveal from="up"><img src="/logo.png" alt="" className="mx-auto h-20 w-auto brightness-0 invert md:h-24" /></Reveal>
            <Reveal from="up" delay={100}><h2 className={`${h2} mt-8`}>¿Lista para tu turno?</h2></Reveal>
            <Reveal from="up" delay={200}><p className="mx-auto mt-5 max-w-xl text-lg text-white/80">Reservá online en minutos o escribinos por WhatsApp y te ayudamos a elegir.</p></Reveal>
            <Reveal from="up" delay={300}>
              <div className="mt-10 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row">
                <Link href="/turnos" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#12A5A0] px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] shadow-[0_18px_40px_-14px_rgba(18,165,160,.9)] transition-all hover:-translate-y-0.5 hover:bg-[#0E8F8B]">Reservar turno <IcoFlecha className="h-4 w-4" /></Link>
                {wa && <a href={`${wa}?text=${encodeURIComponent("Hola! Quisiera consultar por un turno.")}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-10 py-4 text-sm font-semibold uppercase tracking-[0.18em] transition-all hover:-translate-y-0.5 hover:bg-[#1fb957]"><IcoWsp className="h-5 w-5" />Escribinos</a>}
              </div>
              {(negocio.instagram || negocio.facebook) && (
                <div className="mt-8 flex justify-center gap-3">
                  {negocio.instagram && <a href={negocio.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid h-12 w-12 place-items-center rounded-full border border-white/40 transition hover:bg-white hover:text-brand-dark"><IcoInsta className="h-6 w-6" /></a>}
                  {negocio.facebook && <a href={negocio.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid h-12 w-12 place-items-center rounded-full border border-white/40 transition hover:bg-white hover:text-brand-dark"><IcoFace className="h-6 w-6" /></a>}
                </div>
              )}
            </Reveal>
          </div>
          <footer className="border-t border-white/15 bg-[#012f33] text-white/70">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-sm sm:flex-row sm:items-center sm:justify-between md:px-8">
              <p>© {new Date().getFullYear()} {site.nombre}</p>
              <a href={site.credito.url} target="_blank" rel="noreferrer" className="hover:text-white">{site.credito.texto}</a>
            </div>
          </footer>
        </section>
      </main>

      {wa && (
        <a href={`${wa}?text=${encodeURIComponent("Hola! Quisiera consultar por un turno.")}`} target="_blank" rel="noreferrer" aria-label="Escribinos por WhatsApp"
          className="fixed bottom-5 right-5 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_14px_30px_-10px_rgba(37,211,102,.8)] transition-transform hover:scale-110 lg:right-16"><IcoWsp className="h-7 w-7" /></a>
      )}
    </>
  );
}
