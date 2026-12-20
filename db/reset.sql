-- Borra TODO lo del sistema (tablas, vistas y funciones). Solo para desarrollo o para empezar de cero.
drop view if exists saldos_clientas;
drop view if exists horarios_ocupados;
drop table if exists turnos_historial, movimientos, turnos, clientas, bloqueos, horarios_atencion,
  promociones, servicios, categorias, mensajes_plantilla, usuarios, sesiones, limite_intentos, auditoria, admins, config cascade;
drop function if exists turnos_antes_de_guardar();
drop function if exists turnos_registrar_historial();
drop function if exists set_actualizado_en();
