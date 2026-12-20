-- ================================================================
-- DESCRIPCIONES DE EJEMPLO para la página de cada servicio (/servicios/...).
-- Correr en el SQL Editor de Neon (se puede repetir). Son textos de ejemplo: Noelia los corrige a su gusto.
-- Cada párrafo va separado por una línea en blanco. Reemplaza solo las descripciones vacías o las cortas de ejemplo (menos de 60 letras),
-- así que un texto que Noelia ya haya escrito a mano no se pisa.
-- ================================================================
update servicios set descripcion = 'Depilación con la técnica del sistema español, pensada para dejar la piel suave y prolija.' || E'\n\n' || 'Contanos si tenés la piel sensible o alguna consulta antes de tu turno y lo conversamos por WhatsApp.'
  where nombre ilike 'Depilaci%' and (descripcion is null or length(descripcion) < 60);
update servicios set descripcion = 'Lifting de pestañas para realzar tu mirada con un efecto natural, sin extensiones.' || E'\n\n' || 'Si usás lentes de contacto o tenés alguna sensibilidad, avisanos al reservar.'
  where nombre ilike 'Lifting%' and (descripcion is null or length(descripcion) < 60);
update servicios set descripcion = 'Laminado de cejas para lograr una forma ordenada, definida y con mejor aspecto.' || E'\n\n' || 'Te asesoramos en el momento sobre el resultado que mejor va con tu rostro.'
  where nombre ilike 'Laminado%' and (descripcion is null or length(descripcion) < 60);
update servicios set descripcion = 'Madero terapia: masaje corporal con instrumentos de madera, para trabajar el cuerpo y relajarte.' || E'\n\n' || 'Si tenés alguna molestia o consulta, escribinos antes de reservar.'
  where nombre ilike 'Madero%' and (descripcion is null or length(descripcion) < 60);
update servicios set descripcion = 'Diseño de cejas a medida, según la forma de tu rostro y lo que prefieras.' || E'\n\n' || 'Un servicio rápido para llevar la mirada siempre prolija.'
  where nombre ilike 'Diseño de cejas%' and (descripcion is null or length(descripcion) < 60);
update servicios set descripcion = 'Henna en cejas para darles color y densidad visual, con una terminación natural.' || E'\n\n' || 'Consultanos por el tono que más te convenga.'
  where nombre ilike 'Henna%' and (descripcion is null or length(descripcion) < 60);
update servicios set descripcion = 'Masajes descontracturantes para aliviar la tensión muscular y relajar el cuerpo.' || E'\n\n' || 'Contanos qué zona querés trabajar al reservar.'
  where nombre ilike 'Masajes%' and (descripcion is null or length(descripcion) < 60);
