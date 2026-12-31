"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { RealProvider, useReal } from "./real";
import { AvisoProvider } from "./aviso";
import { Icon } from "./ui";

type RolU = "superadmin" | "admin" | "empleada";
const TODOS: RolU[] = ["superadmin", "admin", "empleada"];
const GESTION: RolU[] = ["superadmin", "admin"];
const NAV: { href: string; n: string; t: string; roles: RolU[] }[] = [
  { href: "/admin", n: "turnos", t: "Turnos", roles: TODOS },
  { href: "/admin/agenda", n: "agenda", t: "Agenda", roles: TODOS },
  { href: "/admin/clientas", n: "clientas", t: "Clientas", roles: TODOS },
  { href: "/admin/cuentas", n: "cuentas", t: "Cuentas corrientes", roles: GESTION },
  { href: "/admin/servicios", n: "servicios", t: "Servicios", roles: GESTION },
  { href: "/admin/promos", n: "promos", t: "Promos", roles: GESTION },
  { href: "/admin/resenas", n: "promos", t: "Reseñas", roles: GESTION },
  { href: "/admin/horarios", n: "horarios", t: "Horarios y bloqueos", roles: GESTION },
  { href: "/admin/config", n: "config", t: "Configuración", roles: GESTION },
  { href: "/admin/usuarios", n: "clientas", t: "Usuarios", roles: ["superadmin"] },
];

function Menu({ onGo, rol }: { onGo?: () => void; rol: RolU }) {
  const path = usePathname();
  const { pendientes: pend } = useReal();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.filter((i) => i.roles.includes(rol)).map((i) => {
        const on = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} onClick={onGo}
            className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${on ? "bg-white text-brand-dark shadow-lg" : "text-white/80 hover:bg-white/10 hover:text-white"}`}>
            <Icon n={i.n} className={`h-5 w-5 transition-transform ${on ? "" : "group-hover:scale-110"}`} />
            <span className="flex-1">{i.t}</span>
            {i.n === "turnos" && pend > 0 && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-amber-950">{pend}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Side({ onGo, usuario }: { onGo?: () => void; usuario: Usuario }) {
  const r = useRouter();
  async function salir() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    r.push("/admin/login"); r.refresh();
  }
  return (
    <div className="flex h-full flex-col gap-6 bg-gradient-to-b from-brand to-deep p-5">
      <Link href="/admin" onClick={onGo} className="block"><img src="/logo-redondo.png" alt="Noelia Flores" className="mx-auto h-24 w-24 rounded-full shadow-lg" /></Link>
      <Menu onGo={onGo} rol={usuario.rol} />
      <div className="mt-auto flex flex-col gap-1 border-t border-white/15 pt-4">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-white/80 hover:bg-white/10"><Icon n="globo" />Ver la web</Link>
        {usuario.rol !== "superadmin" && <Link href="/admin/cambiar-clave" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-white/80 hover:bg-white/10"><Icon n="config" />Cambiar mi clave</Link>}
        <button onClick={salir} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm text-white/80 hover:bg-white/10"><Icon n="salir" />Salir · {usuario.nombre.split(" ")[0]}</button>
      </div>
    </div>
  );
}

export interface Usuario { nombre: string; rol: RolU }

export default function AdminShell({ children, usuario }: { children: React.ReactNode; usuario: Usuario }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <AvisoProvider>
      <RealProvider>
      <div className="min-h-screen bg-mint-soft">
        <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block"><Side usuario={usuario} /></aside>
        <header className="sticky top-0 z-30 flex items-center justify-between bg-white/90 px-4 py-3 shadow-sm backdrop-blur lg:hidden">
          <img src="/logo-redondo.png" alt="Noelia Flores" className="h-10 w-10 rounded-full" />
          <button onClick={() => setAbierto(true)} className="rounded-xl bg-mint p-2.5 text-brand-dark" aria-label="Menú"><Icon n="menu" /></button>
        </header>
        {abierto && (
          <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setAbierto(false)}>
            <div className="absolute inset-0 bg-ink/40" />
            <div className="absolute inset-y-0 left-0 w-72 max-w-[85%]" onClick={(e) => e.stopPropagation()}><Side usuario={usuario} onGo={() => setAbierto(false)} /></div>
          </div>
        )}
        <main className="px-4 py-6 sm:px-8 lg:ml-64 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
      </RealProvider>
    </AvisoProvider>
  );
}
