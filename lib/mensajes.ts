// Arma los mensajes de WhatsApp a partir de las plantillas guardadas en la base.
export function fechaLarga(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(fecha + "T12:00:00Z"))
    .replace(",", "");
}

export function armarMensaje(plantilla: string, vars: Record<string, string>): string {
  return plantilla.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}

export function linkWhatsApp(telefono: string, texto: string): string {
  return `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
}
