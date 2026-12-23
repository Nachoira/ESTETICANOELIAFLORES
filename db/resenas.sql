-- Reseñas de clientas que se muestran en la web. Correr una sola vez en el SQL Editor de Neon.
-- Se cargan desde el panel (menú "Reseñas"). Solo cargá opiniones reales y con permiso de la clienta.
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
