import { normalizarTelefono } from "@/lib/telefono";

// El WhatsApp del negocio puede venir de la variable de entorno WHATSAPP_NEGOCIO (no queda en el código ni en la base).
// Si está definida y es válida, tiene prioridad sobre lo cargado en el panel.
function deEntorno(): string | null {
  const e = process.env.WHATSAPP_NEGOCIO?.trim();
  return e ? normalizarTelefono(e) : null;
}
export const wspFijadoPorServidor = () => deEntorno() !== null;
export const whatsappDelNegocio = (deConfig?: unknown) => deEntorno() ?? String(deConfig ?? "").replace(/\D/g, "");
