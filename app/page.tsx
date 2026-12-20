import { site, servicios } from "@/lib/site";
import Reveal from "./Reveal";

const wa = `https://wa.me/${site.whatsapp}`;
const btn = "inline-flex items-center justify-center rounded-lg px-5 py-3 text-base font-semibold transition-all duration-300";
const nav = [["Servicios", "#servicios"], ["Nosotros", "#nosotros"], ["Turnos", "#turnos"], ["Ubicación", "#ubicacion"]];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <a href="#" aria-label={site.nombre}><img src="/logo.png" alt={site.nombre} className="h-12 w-auto md:h-14" /></a>
          <nav className="hidden gap-7 text-[15px] md:flex">
            {nav.map(([t, h]) => (
              <a key={h} href={h} className="hover:text-brand">{t}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href="#turnos" className={`${btn} bg-brand py-2 text-white hover:bg-brand-dark`}>Reservar turno</a>
            <details className="relative md:hidden">
              <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-2 text-sm">Menú</summary>
              <div className="absolute right-0 mt-2 flex w-44 flex-col gap-1 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                {nav.map(([t, h]) => (
                  <a key={h} href={h} className="rounded px-3 py-2 hover:bg-mint">{t}</a>
                ))}
              </div>
            </details>
          </div>
        </div>
      </header>

      <main>
        <section className="grid md:grid-cols-[1fr_1.05fr]">
          <div className="mx-auto flex max-w-xl flex-col justify-center px-5 py-12 md:py-20 md:pl-10">
            <span className="mb-5 w-fit rounded-full bg-mint px-4 py-1.5 text-sm font-medium text-brand-dark">
              Depilación láser y estética
            </span>
            <h1 className="font-display text-5xl font-semibold leading-[1.05] md:text-6xl">
              Depilación láser y cuidado de tu piel
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              Depilación láser, tratamientos faciales y corporales, y manicura. Elegí tu servicio y reservá tu turno online.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#turnos" className={`${btn} bg-brand text-white hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lift`}>Reservar turno</a>
              <a href="#servicios" className={`${btn} border border-slate-300 text-brand hover:-translate-y-0.5 hover:bg-mint hover:shadow-soft`}>Ver servicios</a>
            </div>
            <ul className="mt-8 grid gap-2 border-t border-slate-200 pt-6 text-[15px] text-slate-700 sm:grid-cols-2">
              {["Turnos online", "Confirmación por WhatsApp", "Servicios para cada necesidad", "Atención personalizada"].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="text-brand">✓</span>{t}</li>
              ))}
            </ul>
          </div>
          <Reveal from="right" className="hero-rv relative h-80 overflow-hidden md:h-auto md:min-h-[560px]"><img src={site.heroImage} alt="Sesión de depilación láser en cabina" className="absolute inset-0 h-full w-full object-cover" /></Reveal>
        </section>

        <section id="servicios" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
          <h2 className="font-display text-4xl font-semibold">Servicios</h2>
          <p className="mt-2 max-w-xl text-slate-600">Todo lo que hacemos, en un solo lugar.</p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {servicios.map((s, i) => (
              <Reveal key={s.titulo} from={i % 2 ? "right" : "left"} delay={i * 120} className="h-full">
              <article className="group h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-soft transition duration-500 hover:-translate-y-1 hover:shadow-lift">
                <div className="h-48 overflow-hidden"><img src={s.img} alt={s.titulo} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" /></div>
                <div className="p-5">
                  <h3 className="font-display text-2xl font-semibold">{s.titulo}</h3>
                  <p className="mt-1 text-[15px] text-slate-600">{s.texto}</p>
                  <a href="#turnos" className="mt-4 inline-block text-[15px] font-semibold text-brand hover:underline">Reservar</a>
                </div>
              </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="nosotros" className="scroll-mt-20 bg-mint">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
            <Reveal from="left"><div className="group h-80 overflow-hidden rounded-xl shadow-lift"><img src="/images/nosotros.jpg" alt="Interior de la estética" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div></Reveal>
            <div>
              <h2 className="font-display text-4xl font-semibold">Un espacio pensado para vos</h2>
              <p className="mt-4 max-w-md text-slate-700">
                {/* TODO: reemplazar por el texto real de la estética */}
                Texto sobre la estética: quiénes somos, cómo trabajamos y qué nos diferencia.
              </p>
            </div>
          </div>
        </section>

        <section id="turnos" className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-semibold">Reservá tu turno</h2>
            <p className="mt-4 max-w-md text-slate-600">
              Elegí el servicio, el día y el horario. Te enviamos la confirmación por WhatsApp.
            </p>
            {/* TODO: acá va el sistema de turnos (servicio > fecha y hora > datos > confirmar) */}
            <a href="/turnos" className={`${btn} mt-6 bg-brand text-white hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lift`}>Solicitar turno</a>
          </div>
          <Reveal from="right"><div className="group h-72 overflow-hidden rounded-xl shadow-lift"><img src="/images/turnos.jpg" alt="Manos con manicura" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div></Reveal>
        </section>

        <section id="ubicacion" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-16">
          <h2 className="font-display text-4xl font-semibold">Ubicación</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1.4fr]">
            <div className="space-y-2 text-slate-700">
              <p className="font-semibold">{site.direccion}</p>
              <p>{site.horarios}</p>
            </div>
            {site.mapaEmbed ? (
              <iframe src={site.mapaEmbed} title="Mapa" loading="lazy" className="h-72 w-full rounded-xl border-0 shadow-soft" />
            ) : (
              <div className="grid h-72 place-items-center rounded-xl bg-mint text-slate-500 shadow-soft">Mapa de Google Maps</div>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-ink text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-white">{site.nombre}</p>
          <div className="flex gap-5 text-[15px]">
            <a href={site.instagram} className="hover:text-white">Instagram</a>
            <a href={site.facebook} className="hover:text-white">Facebook</a>
            <a href={wa} className="hover:text-white">WhatsApp</a>
          </div>
        </div>
      </footer>
    </>
  );
}
