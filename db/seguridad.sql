-- ================================================================
-- SEGURIDAD: correr UNA vez en el SQL Editor de Neon (es seguro volver a correrlo).
-- Requiere que ya exista la tabla "usuarios" (db/schema.sql).
-- Qué hace:
--   * deja en la base solo los roles admin y empleada (el superadmin va en variables de entorno del servidor)
--   * crea sesiones, limite_intentos y auditoria
--   * borra cualquier "superadmin" que haya quedado cargado en la tabla usuarios
-- ================================================================
begin;
-- Seguridad. El SUPERADMIN no está en la base: vive en variables de entorno del servidor (SUPERADMIN_*).
-- En la base solo hay usuarios con rol admin o empleada, que crea y administra el superadmin desde el panel.
-- admin: todo menos usuarios. empleada: turnos, agenda y clientas.
alter table usuarios drop constraint if exists usuarios_rol_check;
alter table usuarios add column if not exists debe_cambiar_clave boolean not null default false;
alter table usuarios add column if not exists ultimo_acceso timestamptz;
alter table usuarios drop constraint if exists usuarios_email_minuscula;
alter table usuarios add constraint usuarios_email_minuscula check (email = lower(email));

-- Sesiones: se guarda solo el hash del token (si alguien roba la base, no puede usar las sesiones).
-- usuario_id es null cuando la sesión es la del superadmin (que no está en la base).
create table if not exists sesiones (
  token_hash text primary key,
  usuario_id integer references usuarios(id) on delete cascade,
  superadmin boolean not null default false,
  creada_en timestamptz not null default now(),
  expira_en timestamptz not null,
  ip text,
  agente text
);
alter table sesiones alter column usuario_id drop not null;
alter table sesiones add column if not exists superadmin boolean not null default false;
alter table sesiones drop constraint if exists sesiones_dueno;
alter table sesiones add constraint sesiones_dueno check (superadmin or usuario_id is not null);
create index if not exists sesiones_usuario_idx on sesiones (usuario_id);
create index if not exists sesiones_expira_idx on sesiones (expira_en);

-- Límite de intentos (funciona en Vercel porque vive en la base, no en memoria).
create table if not exists limite_intentos (
  clave text primary key,
  cuenta integer not null default 0,
  ventana_inicio timestamptz not null default now(),
  bloqueado_hasta timestamptz
);

-- Registro de seguridad: quién entró, quién falló, qué se cambió en usuarios.
create table if not exists auditoria (
  id bigint generated always as identity primary key,
  cuando timestamptz not null default now(),
  usuario_id integer references usuarios(id) on delete set null,
  evento text not null,
  detalle text,
  ip text
);
create index if not exists auditoria_cuando_idx on auditoria (cuando desc);

-- Limpieza de una versión anterior que guardaba el superadmin en la base.
delete from sesiones where usuario_id in (select id from usuarios where rol = 'superadmin');
alter table usuarios drop constraint if exists usuarios_rol_check;
delete from usuarios where rol = 'superadmin';
alter table usuarios add constraint usuarios_rol_check check (rol in ('admin','empleada'));

commit;
