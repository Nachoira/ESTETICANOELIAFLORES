"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-mint-soft px-5 text-center">
      <div>
        <h1 className="font-display text-4xl font-medium text-ink sm:text-5xl">Algo salió mal</h1>
        <p className="mx-auto mt-3 max-w-md text-slate-600">No pudimos cargar esta página. Probá de nuevo en unos segundos.</p>
        <button onClick={reset} className="mt-7 rounded-full bg-brand px-9 py-4 text-sm font-semibold uppercase tracking-[0.18em] text-white hover:bg-brand-dark">Reintentar</button>
      </div>
    </main>
  );
}
