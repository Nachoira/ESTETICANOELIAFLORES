-- ================================================================
-- TURNOS EN EL PANEL: correr UNA vez en el SQL Editor de Neon (se puede repetir sin problema).
-- Agrega la marca "comprobante recibido" a los turnos.
-- ================================================================
alter table turnos add column if not exists comprobante boolean not null default false;
