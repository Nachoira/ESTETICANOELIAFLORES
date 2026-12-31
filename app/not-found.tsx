import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-gradient-to-br from-deep via-brand-dark to-brand px-5 text-center text-white">
      <div>
        <img src="/logo-redondo.png" alt="" className="mx-auto h-24 w-24 rounded-full shadow-xl" />
        <h1 className="mt-8 font-display text-5xl font-medium sm:text-6xl">Esta página no existe</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-white/80">Puede que el link haya cambiado. Volvé al inicio o reservá tu turno.</p>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
          <Link href="/" className="rounded-full border border-white/60 px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] hover:bg-white hover:text-brand-dark">Ir al inicio</Link>
          <Link href="/turnos" className="rounded-full bg-accent px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] hover:bg-accent-dark">Reservar turno</Link>
        </div>
      </div>
    </main>
  );
}
