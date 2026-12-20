// Normaliza un teléfono argentino al formato de WhatsApp: 549 + código de área + número (sin 0 ni 15).
// Devuelve null si no se puede interpretar (ej. falta el código de área).
export function normalizarTelefono(entrada: string): string | null {
  let d = entrada.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("549")) d = d.slice(3);
  else if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 12) {
    // Formato viejo con "15": 381 15 4123456
    for (const area of [2, 3, 4]) {
      if (d.slice(area, area + 2) === "15") {
        d = d.slice(0, area) + d.slice(area + 2);
        break;
      }
    }
  }
  return d.length === 10 ? "549" + d : null;
}
