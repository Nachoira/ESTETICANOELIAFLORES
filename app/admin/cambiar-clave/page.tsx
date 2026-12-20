import { redirect } from "next/navigation";
import { usuarioActual } from "@/lib/auth";
import Formulario from "./Formulario";

export const dynamic = "force-dynamic";

export default async function CambiarClave() {
  const u = await usuarioActual();
  if (!u) redirect("/admin/login");
  if (u.rol === "superadmin") redirect("/admin"); // su clave está en el servidor
  return <Formulario obligatorio={u.debeCambiarClave} nombre={u.nombre} />;
}
