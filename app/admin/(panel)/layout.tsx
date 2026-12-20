import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { puedeVer, rutaActual, usuarioActual } from "@/lib/auth";
import AdminShell from "../AdminShell";

export const metadata: Metadata = { title: "Panel · Noelia Flores", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Se verifica en el servidor, en cada carga: sesión válida en la base, clave no temporal y rol con permiso para esta pantalla.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await usuarioActual();
  if (!u) redirect("/admin/login");
  if (u.debeCambiarClave) redirect("/admin/cambiar-clave");
  if (!puedeVer(u.rol, rutaActual())) redirect("/admin");
  return <AdminShell usuario={{ nombre: u.nombre, rol: u.rol }}>{children}</AdminShell>;
}
