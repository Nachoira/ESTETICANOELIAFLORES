-- SOLO PARA PROBAR (desarrollo): horarios de ejemplo y dos clientas. No usar en producción.
insert into horarios_atencion (dia_semana, hora_desde, hora_hasta)
select d, h.desde::time, h.hasta::time
from generate_series(1, 5) as d
cross join (values ('09:00','13:00'), ('16:00','20:00')) as h(desde, hasta)
where not exists (select 1 from horarios_atencion);

insert into clientas (nombre, telefono) values
  ('Clienta de prueba 1', '5493810000001'),
  ('Clienta de prueba 2', '5493810000002')
on conflict (telefono) do nothing;
