-- Sistema de gestión - Noelia Flores Centro de Estética
-- PostgreSQL / Neon. Se puede ejecutar más de una vez sin romper nada.
-- Convenciones: fechas en timestamptz (hora de Tucumán se resuelve en la app), teléfonos solo dígitos con código de país.

-- ============ Configuración editable desde el panel ============
create table if not exists config (
  clave text primary key,
  valor jsonb not null default '{}'::jsonb,
  actualizado_en timestamptz not null default now()
);

-- ============ Catálogo ============
create table if not exists categorias (
  id integer generated always as identity primary key,
  nombre text not null unique,
  descripcion text,
  imagen_url text,
  visible boolean not null default true,
  orden integer not null default 0
);

create table if not exists servicios (
  id integer generated always as identity primary key,
  categoria_id integer references categorias(id) on delete set null,
  nombre text not null unique,
  descripcion text,
  duracion_min integer not null default 60 check (duracion_min > 0),
  precio numeric(12,2) check (precio is null or precio >= 0),
  imagen_url text,
  visible boolean not null default true,   -- mostrar u ocultar en la web
  orden integer not null default 0,
  creado_en timestamptz not null default now()
);

-- Promociones que se arman en el panel y se muestran en la web
create table if not exists promociones (
  id integer generated always as identity primary key,
  titulo text not null,
  descripcion text,
  precio numeric(12,2) check (precio is null or precio >= 0),
  imagen_url text,
  servicio_id integer references servicios(id) on delete set null,
  desde date,
  hasta date,
  visible boolean not null default true,
  orden integer not null default 0,
  creado_en timestamptz not null default now(),
  check (hasta is null or desde is null or hasta >= desde)
);

-- ============ Agenda ============
-- dia_semana: 0 = domingo ... 6 = sábado. Un día puede tener varios tramos (mañana y tarde).
create table if not exists horarios_atencion (
  id integer generated always as identity primary key,
  dia_semana smallint not null check (dia_semana between 0 and 6),
  hora_desde time not null,
  hora_hasta time not null,
  activo boolean not null default true,
  check (hora_hasta > hora_desde)
);

-- Feriados, vacaciones o un horario puntual que no se puede reservar
create table if not exists bloqueos (
  id integer generated always as identity primary key,
  desde timestamptz not null,
  hasta timestamptz not null,
  motivo text,
  creado_en timestamptz not null default now(),
  check (hasta > desde)
);

-- ============ Clientas ============
-- telefono: solo dígitos con código de país, ej. 5493811234567 (sirve para el link wa.me)
create table if not exists clientas (
  id integer generated always as identity primary key,
  nombre text not null,
  telefono text not null unique check (telefono ~ '^[0-9]{10,15}$'),
  notas text,
  creado_en timestamptz not null default now()
);

-- ============ Turnos ============
-- Un turno 'pendiente' o 'aceptado' ocupa su horario: nadie más puede elegirlo.
-- Si se rechaza, cancela o queda como realizado/ausente, el horario se libera.
create table if not exists turnos (
  id integer generated always as identity primary key,
  clienta_id integer not null references clientas(id) on delete restrict,
  servicio_id integer not null references servicios(id) on delete restrict,
  inicio timestamptz not null,
  fin timestamptz not null,
  estado text not null default 'pendiente'
    check (estado in ('pendiente','aceptado','rechazado','cancelado','realizado','ausente')),
  origen text not null default 'web' check (origen in ('web','panel')),
  precio numeric(12,2) check (precio is null or precio >= 0),
  comprobante boolean not null default false,  -- la clienta ya mandó el comprobante de la seña
  notas text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (fin > inicio),
  -- La base de datos misma impide dos turnos activos superpuestos (aunque dos personas reserven a la vez).
  constraint turnos_sin_superposicion
    exclude using gist (tstzrange(inicio, fin, '[)') with &&)
    where (estado in ('pendiente','aceptado'))
);
create index if not exists turnos_inicio_idx on turnos (inicio);
create index if not exists turnos_estado_idx on turnos (estado);
create index if not exists turnos_clienta_idx on turnos (clienta_id);

-- Historial de cambios de estado de cada turno
create table if not exists turnos_historial (
  id integer generated always as identity primary key,
  turno_id integer not null references turnos(id) on delete cascade,
  estado_anterior text,
  estado_nuevo text not null,
  creado_en timestamptz not null default now()
);
create index if not exists turnos_historial_turno_idx on turnos_historial (turno_id);

-- ============ Contabilidad: cuenta corriente por clienta ============
-- 'cargo' = lo que debe la clienta. 'pago' = lo que pagó (seña, saldo).
create table if not exists movimientos (
  id integer generated always as identity primary key,
  clienta_id integer not null references clientas(id) on delete restrict,
  turno_id integer references turnos(id) on delete set null,
  tipo text not null check (tipo in ('cargo','pago')),
  concepto text,
  metodo text check (metodo is null or metodo in ('transferencia','efectivo','otro')),
  monto numeric(12,2) not null check (monto > 0),
  fecha date not null default current_date,
  creado_en timestamptz not null default now()
);
create index if not exists movimientos_clienta_idx on movimientos (clienta_id);
create index if not exists movimientos_turno_idx on movimientos (turno_id);

-- ============ Mensajes de WhatsApp armados para cada caso ============
-- Variables disponibles: {nombre} {servicio} {fecha} {hora}
create table if not exists mensajes_plantilla (
  clave text primary key,
  descripcion text not null,
  texto text not null,
  actualizado_en timestamptz not null default now()
);

-- ============ Usuarios del panel (roles básicos) ============
-- admin: todo (incluye contabilidad y configuración). empleada: turnos y clientas.
create table if not exists usuarios (
  id integer generated always as identity primary key,
  nombre text not null,
  email text not null unique,
  password_hash text not null,
  rol text not null default 'empleada',
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
alter table turnos add column if not exists comprobante boolean not null default false;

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

-- ============ Automatismos ============
create or replace function turnos_antes_de_guardar() returns trigger language plpgsql as $$
begin
  new.actualizado_en = now();
  return new;
end $$;

create or replace function turnos_registrar_historial() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    insert into turnos_historial (turno_id, estado_anterior, estado_nuevo) values (new.id, null, new.estado);
  elsif new.estado is distinct from old.estado then
    insert into turnos_historial (turno_id, estado_anterior, estado_nuevo) values (new.id, old.estado, new.estado);
  end if;
  return null;
end $$;

drop trigger if exists turnos_actualizado on turnos;
create trigger turnos_actualizado before update on turnos
  for each row execute function turnos_antes_de_guardar();

drop trigger if exists turnos_historial_trg on turnos;
create trigger turnos_historial_trg after insert or update on turnos
  for each row execute function turnos_registrar_historial();

-- ============ Vistas ============
-- Saldo por clienta: quién debe y cuánto (saldo > 0 = debe)
create or replace view saldos_clientas as
select c.id as clienta_id, c.nombre, c.telefono,
  coalesce(sum(m.monto) filter (where m.tipo = 'cargo'), 0) as cargos,
  coalesce(sum(m.monto) filter (where m.tipo = 'pago'), 0) as pagos,
  coalesce(sum(m.monto) filter (where m.tipo = 'cargo'), 0)
    - coalesce(sum(m.monto) filter (where m.tipo = 'pago'), 0) as saldo
from clientas c
left join movimientos m on m.clienta_id = c.id
group by c.id;

-- Horarios tomados, sin datos personales: es lo que consulta la web para no ofrecerlos
create or replace view horarios_ocupados as
select inicio, fin from turnos
where estado in ('pendiente','aceptado') and fin > now();

-- ============ Datos iniciales (editables desde el panel) ============
insert into categorias (nombre, orden) values
  ('Depilación', 1),
  ('Lifting, laminado y henna', 2),
  ('Diseño de cejas', 3),
  ('Masoterapia', 4)
on conflict (nombre) do nothing;

-- Duraciones de ejemplo: confirmar con Noelia
insert into servicios (categoria_id, nombre, descripcion, duracion_min, orden)
select c.id, s.nombre, s.descripcion, s.duracion, s.orden
from (values
  ('Depilación',                 'Depilación (sistema español)', 'Depilación con cera, sistema español.', 45, 1),
  ('Lifting, laminado y henna',  'Lifting de pestañas',          'Curvatura y definición natural de las pestañas.', 60, 2),
  ('Lifting, laminado y henna',  'Laminado de cejas',            'Cejas ordenadas y definidas.', 45, 3),
  ('Masoterapia',                'Madero terapia',               'Masaje modelador con maderas.', 60, 4),
  ('Diseño de cejas',            'Diseño de cejas',              'Diseño a medida según tu rostro.', 30, 5),
  ('Lifting, laminado y henna',  'Henna en cejas',               'Color y relleno de cejas con henna.', 30, 6),
  ('Masoterapia',                'Masajes descontracturantes',   'Alivio de tensiones y contracturas.', 60, 7)
) as s(categoria, nombre, descripcion, duracion, orden)
join categorias c on c.nombre = s.categoria
on conflict (nombre) do nothing;

insert into config (clave, valor) values
  ('negocio', '{"nombre":"Noelia Flores · Centro de Estética","whatsapp":"","zona_horaria":"America/Argentina/Tucuman"}'),
  ('transferencia', '{"alias":"","cbu":"","titular":"","sena_monto":null}'),
  ('agenda', '{"intervalo_min":30,"anticipacion_horas":2,"dias_hacia_adelante":60}')
on conflict (clave) do nothing;

insert into mensajes_plantilla (clave, descripcion, texto) values
  ('solicitud',   'La clienta pide un turno (sale desde la web hacia el WhatsApp del centro)',
   'Hola, soy {nombre}. Quiero solicitar un turno para {servicio} el {fecha} a las {hora}. Te envío el comprobante de la seña.'),
  ('aceptado',    'El centro confirma el turno',
   'Hola {nombre}, tu turno de {servicio} quedó confirmado para el {fecha} a las {hora}. ¡Te esperamos!'),
  ('rechazado',   'El centro no puede atender en ese horario',
   'Hola {nombre}, lamentablemente no podemos atenderte el {fecha} a las {hora}. ¿Querés que busquemos otro horario?'),
  ('cancelado',   'El turno se cancela',
   'Hola {nombre}, tu turno de {servicio} del {fecha} a las {hora} fue cancelado. Cuando quieras, coordinamos uno nuevo.'),
  ('recordatorio','Recordatorio antes del turno',
   'Hola {nombre}, te recordamos tu turno de {servicio} el {fecha} a las {hora}. ¿Nos confirmás que venís?')
on conflict (clave) do nothing;

-- Reseñas mostradas en la web (se cargan desde el panel).
create table if not exists resenas (
  id         serial primary key,
  nombre     text not null check (char_length(nombre) between 2 and 60),
  texto      text not null check (char_length(texto) between 10 and 500),
  estrellas  smallint not null default 5 check (estrellas between 1 and 5),
  servicio   text check (servicio is null or char_length(servicio) <= 80),
  visible    boolean not null default true,
  orden      integer not null default 0,
  creado_en  timestamptz not null default now()
);
create index if not exists resenas_visibles on resenas (visible, orden desc, id desc);
