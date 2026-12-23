// Íconos simples de línea para la home.
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", "aria-hidden": true } as const;
export const IcoCalendario = (p: { className?: string }) => <svg {...base} className={p.className}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>;
export const IcoWsp = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M20 11.5a8 8 0 0 1-11.9 7L4 19.5l1.1-3.9A8 8 0 1 1 20 11.5Z" /><path d="M9 8.8c.3 2.6 2.6 5 5.4 5.6l1.2-1.3-2-1-.9.7a4 4 0 0 1-1.9-1.9l.7-.9-1-2L9 8.8Z" /></svg>;
export const IcoCorazon = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" /></svg>;
export const IcoFlecha = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const IcoAbajo = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M12 5v14M6 13l6 6 6-6" /></svg>;
export const IcoPin = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></svg>;
export const IcoReloj = (p: { className?: string }) => <svg {...base} className={p.className}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
export const IcoInsta = (p: { className?: string }) => <svg {...base} className={p.className}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.8" /><circle cx="17" cy="7" r=".6" fill="currentColor" /></svg>;
export const IcoFace = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M14 8h2.5V4.5H14a3.5 3.5 0 0 0-3.5 3.5v2H8V13.5h2.5V21H14v-7.5h2.4l.6-3.5H14V8.6c0-.4.2-.6.6-.6Z" /></svg>;
export const IcoCerrar = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M6 6l12 12M18 6 6 18" /></svg>;
export const IcoMenu = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M4 8h16M4 16h16" /></svg>;
export const IcoIzq = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M15 5l-7 7 7 7" /></svg>;
export const IcoDer = (p: { className?: string }) => <svg {...base} className={p.className}><path d="M9 5l7 7-7 7" /></svg>;
