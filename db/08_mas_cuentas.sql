-- =====================================================================
-- ReCircula Campus · 08_mas_cuentas.sql
-- Más cuentas FICTICIAS de demostración (sin datos reales). Es idempotente:
-- se puede ejecutar varias veces y no duplica nada.
--
-- Esto crea solo la fila en `usuarios` con su rol. Para poder iniciar sesión, cada
-- correo también debe existir en Supabase: Authentication → Users → Add user
-- (marca «Auto Confirm User»). Cuando existe, el trigger on_auth_user_created
-- vincula la cuenta con esta fila y CONSERVA el rol que se asigna aquí.
-- Las contraseñas se crean en Supabase y se guardan fuera del repositorio.
-- Ejecutar después de 01_schema.sql y 02_supabase_adapter.sql.
-- =====================================================================
insert into usuarios (nombre, correo, rol) values
  ('Coordinación Suplente', 'coordinacion2@recircula.test',  'coordinador'),
  ('Pedro Alcívar',         'pedro.alcivar@recircula.test',  'propietario'),
  ('Lucía Zambrano',        'lucia.zambrano@recircula.test', 'propietario'),
  ('Diego Cedeño',          'diego.cedeno@recircula.test',   'solicitante'),
  ('Valeria Intriago',      'valeria.intriago@recircula.test','solicitante'),
  ('Mateo Pincay',          'mateo.pincay@recircula.test',   'solicitante')
on conflict (correo) do nothing;

-- Comprobación: debe listar las cuentas con su rol y si ya están vinculadas a Supabase Auth.
select nombre, correo, rol, (auth_id is not null) as vinculada_con_auth
  from usuarios
 where correo like '%@recircula.test'
 order by rol, correo;
