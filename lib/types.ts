export type EstadoTurno = "pendiente" | "aceptado" | "rechazado" | "cancelado" | "realizado" | "ausente";
export type Rol = "admin" | "empleada";

export interface Categoria { id: number; nombre: string; descripcion: string | null; imagen_url: string | null; visible: boolean; orden: number }
export interface Servicio {
  id: number; categoria_id: number | null; nombre: string; descripcion: string | null;
  duracion_min: number; precio: string | null; imagen_url: string | null; visible: boolean; orden: number;
}
export interface Promocion {
  id: number; titulo: string; descripcion: string | null; precio: string | null; imagen_url: string | null;
  servicio_id: number | null; desde: string | null; hasta: string | null; visible: boolean; orden: number;
}
export interface Clienta { id: number; nombre: string; telefono: string; notas: string | null; creado_en: string }
export interface Turno {
  id: number; clienta_id: number; servicio_id: number; inicio: string; fin: string; estado: EstadoTurno;
  origen: "web" | "panel"; precio: string | null; notas: string | null; creado_en: string; actualizado_en: string;
}
export interface Movimiento {
  id: number; clienta_id: number; turno_id: number | null; tipo: "cargo" | "pago"; concepto: string | null;
  metodo: "transferencia" | "efectivo" | "otro" | null; monto: string; fecha: string;
}
export interface SaldoClienta { clienta_id: number; nombre: string; telefono: string; cargos: string; pagos: string; saldo: string }
export interface Usuario { id: number; nombre: string; email: string; rol: Rol; activo: boolean }
