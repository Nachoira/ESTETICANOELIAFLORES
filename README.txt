ESTETICA NOELIA FLORES - proyecto completo

1) npm install
2) Copiar .env.local.example como .env.local y pegar la cadena de Neon en DATABASE_URL
3) npm run db:migrate     (crea las tablas)
   npm run db:seed-dev    (opcional: horarios y clientas de PRUEBA)
   npm run db:reset       (BORRA todo y recrea; pide --force si ya hay turnos)
4) npm run dev            -> http://localhost:3000
   Prueba de base de datos: http://localhost:3000/api/health

Datos editables de la web (nombre, WhatsApp, redes, direccion, hero): lib/site.ts
Logo: public/logo.png    Fotos: public/images/
Esquema de base de datos: db/schema.sql

MODULO 2 - Turnos (clienta)
   Pantalla:  http://localhost:3000/turnos
   Antes de probar, cargar en Neon (SQL Editor) el WhatsApp del centro y los datos de transferencia:
     update config set valor = valor || '{"whatsapp":"549XXXXXXXXXX"}' where clave = 'negocio';
     update config set valor = '{"alias":"","cbu":"","titular":"","sena_monto":null}' where clave = 'transferencia';

MODULO 3 (VISTA DE DISENO): PANEL /admin
- Entrar en http://localhost:3000/admin/login (demo: cualquier usuario/clave).
- Usa datos de ejemplo en memoria (app/admin/store.tsx). Todavia no toca la base: al recargar se reinicia.
- Pantallas: Turnos, Agenda, Clientas, Cuentas corrientes, Servicios, Promos, Horarios y bloqueos, Configuracion.

MODULO 3B: SEGURIDAD
1) En el SQL Editor de Neon, pegar y correr el contenido de db/seguridad.sql (se puede correr mas de una vez).
2) En .env.local agregar (usuario y clave los elegis vos; clave minimo 10 caracteres, sin comillas, evitando $ # y espacios):
   SUPERADMIN_USER=tuusuario
   SUPERADMIN_NAME=Tu Nombre
   SUPERADMIN_PASSWORD=tuclave
   Lo mismo en Vercel > Settings > Environment Variables. El superadmin NO se guarda en la base de datos.
3) Entrar en /admin/login. Desde "Usuarios" el superadmin crea a Noelia (Administradora) y a quien haga falta (se guardan en la base).
Roles: superadmin (todo + usuarios), admin (todo menos usuarios), empleada (turnos, agenda, clientas).

MODULO 4: TURNOS Y AGENDA CONECTADOS A LA BASE
1) En el SQL Editor de Neon correr db/turnos-panel.sql (agrega la marca "comprobante recibido"; se puede repetir).
2) Los turnos que se piden en /turnos aparecen en el panel (se actualiza solo cada 30 segundos).
   Aceptar / Rechazar / Cancelar guardan el cambio y abren WhatsApp con el mensaje; Realizado carga el servicio en la cuenta de la clienta.
   Para que "Realizado" cargue importe, el servicio necesita precio (se edita en el modulo de Servicios; mientras tanto: update servicios set precio = 18000 where id = 1;).
