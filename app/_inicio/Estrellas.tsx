// Estrellas de calificación (solo lectura).
export function Estrellas({ n, className = "" }: { n: number; className?: string }) {
  return (
    <span role="img" aria-label={`${n} de 5 estrellas`} className={`inline-flex gap-0.5 leading-none ${className}`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden className={i <= n ? "text-amber-400" : "text-slate-300"}>★</span>)}
    </span>
  );
}
