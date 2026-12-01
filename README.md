# ReCircula Campus

Aplicación web para prestar y reparar recursos tecnológicos del campus (calculadoras, periféricos y kits estudiantiles) y así reducir compras innecesarias y residuos.

Proyecto de Modelado Ágil de Software (IS-505, 2026-2, Paralelo B), Software 5° "B", ULEAM. Se trabaja con Kanban y XP.

## Estructura

| Carpeta | Contenido | Estado |
|---|---|---|
| `db/` | Base de datos en Supabase (PostgreSQL): esquema, reglas de negocio, permisos, datos de demo (con `08_mas_cuentas.sql` para más cuentas) y pruebas | Esquema completo; la API usa hoy HU-01 a HU-08, HU-10 y HU-11 |
| `api/` | Backend: NestJS (ESM) + Vitest. Valida el login de Supabase, aplica los roles con `@Roles` y consulta la base con SQL ([`api/README.md`](api/README.md)) | Recursos (HU-01, HU-02 y HU-06), solicitudes (HU-03, HU-04 y HU-05) lista de espera (HU-07) órdenes de reparación (HU-08), panel de impacto (HU-10) y mantenimiento de recursos (HU-11) sobre la base de datos. Se empaqueta con el `Dockerfile` y corre en AWS Lambda ([`docs/DEPLOY-API-AWS.md`](docs/DEPLOY-API-AWS.md)) |
| `web/` | Frontend: Vite + React + TypeScript, dividido en componentes, hooks y una carpeta por función. Login con Supabase Auth y pantallas según el rol, con diseño adaptable al móvil ([`web/README.md`](web/README.md)) | HU-01 a HU-08, HU-10 y HU-11 con sesión iniciada |
| `.github/workflows/` | Integración continua y despliegue de la web en AWS (GitHub Actions) | `ci.yml` y `deploy.yml`; configuración en [`docs/DEPLOY-AWS.md`](docs/DEPLOY-AWS.md) |
| `scripts/` | Verificación posterior al despliegue y escaneo de secretos | `smoke-test.sh` y `check-secrets.sh` |
| `docs/` | Guías de despliegue, de la práctica DevOps y de seguridad, y evidencias | [`DEPLOY-AWS.md`](docs/DEPLOY-AWS.md) (web), [`DEPLOY-API-AWS.md`](docs/DEPLOY-API-AWS.md) (API), [`PRACTICA-DEVOPS.md`](docs/PRACTICA-DEVOPS.md), [`SEGURIDAD.md`](docs/SEGURIDAD.md) |

## Arquitectura

```text
web (React) ──login──► Supabase Auth ──► token
web ──/api/... + Authorization: Bearer <token>──► api (NestJS)
api ──valida el token con Supabase Auth, busca al usuario en la tabla usuarios──►
api ──SQL (funciones, triggers y restricciones)──► Supabase PostgreSQL
```

En producción (AWS), todo se sirve bajo el mismo dominio de CloudFront, sin CORS:

```text
navegador ──► CloudFront ──/*──────► S3 privado (web estática)
                         └─/api/*──► Lambda (Function URL, API NestJS) ──► Supabase
```

Una CloudFront Function quita el prefijo `/api` (igual que el proxy de Vite) y otra devuelve `index.html` para las rutas de la SPA. Los pasos están en [`docs/DEPLOY-API-AWS.md`](docs/DEPLOY-API-AWS.md).

- **Base de datos:** las reglas de negocio viven en la base (no se pueden saltar desde la API): fechas válidas, un recurso averiado no se presta, dos préstamos confirmados no se superponen, estados de las solicitudes, lista de espera con promoción automática al devolver y permisos por fila (RLS). Detalle en [`db/README.md`](db/README.md).
- **API:** el usuario sale del token de Supabase, nunca del body de la petición. `AuthGuard` valida el token y `RolesGuard` (con `@Roles`) aplica el rol; un filtro global traduce los errores de la base a respuestas 400, 403, 404 o 409 con mensajes en español, y un interceptor global registra cada petición. Las variables de entorno se validan al arrancar.
- **Web:** guarda la sesión de Supabase, manda el token en cada petición y muestra a cada persona solo lo que corresponde a su rol. Cierra la sesión sola tras 15 minutos sin actividad (con aviso un minuto antes). Cada función es un componente en `web/src/features/`, y todos los botones, etiquetas y mensajes salen de los mismos componentes para verse iguales en escritorio y móvil. Tiene modo claro y oscuro (botón en el login y en el encabezado) que recuerda la elección.

## Roles y qué ve cada uno

| Rol | HU-01 Publicar recurso | HU-02 Consultar catálogo | HU-03 Solicitar préstamo | HU-04 Aprobar o rechazar | HU-05 Registrar devolución | HU-06 Reportar avería | HU-07 Lista de espera | HU-08 Orden de reparación |
|---|---|---|---|---|---|---|---|---|
| Solicitante | No | Sí | Sí | No | No | Sí | Sí | No |
| Propietario | Sí | Sí | No | Sí (solo sus recursos) | No | Sí | No | No |
| Coordinador | Sí | Sí | No | Sí (todos) | Sí | Sí | No | Sí |

El panel de impacto (HU-10), el mantenimiento de recursos (HU-11), la lista de préstamos confirmados y las órdenes de reparación (HU-08) son solo del coordinador.

Ocultar una pantalla en la web es solo comodidad: la regla de verdad está en la API (`RolesGuard` responde 403) y en la base de datos (RNF-03). HU-06 no se limita por rol: cualquier persona con sesión puede reportar una avería.

## Organización del código

```text
api/src/  main.ts · app.module.ts · config/ · common/ (filtro, interceptor, seguridad)
          auth/ (AuthGuard, RolesGuard, @Roles) · db/ · recursos/ · solicitudes/
          lista-espera/ · ordenes-reparacion/ · impacto/
web/src/  App.tsx (arma la página) · components/ (Boton, BotonTema, Lista, Mensajes, Carga, Seccion)
          features/ (impacto, recursos, solicitudes, espera, mantenimiento, ordenes)
          hooks/ (useDatos, useAccion, refresco, useUsuario, useTema) · utils/ (formato, permisos, tema) · styles/ · auth/
```

El detalle, cómo se reparte el estado en la web y la guía de botones y diseño están en [`web/README.md`](web/README.md); el recorrido de una petición y las diferencias con el curso de NestJS, en [`api/README.md`](api/README.md).

## Requisitos

- Node.js 24 (LTS) y npm
- Git
- Un proyecto de [Supabase](https://supabase.com) (plan gratuito) con los usuarios de prueba creados en Authentication → Users

## Configuración

### 1. Base de datos

En el **SQL Editor** de Supabase, cada archivo en una consulta nueva y en este orden (detalle en [`db/README.md`](db/README.md)):

1. `db/01_schema.sql`
2. `db/02_supabase_adapter.sql`
3. `db/03_seed_demo.sql` (datos ficticios, opcional)
4. `db/04_tests.sql` (pruebas de las reglas, opcional)
5. `db/08_mas_cuentas.sql` (más cuentas de demostración, opcional; después hay que crear esos mismos correos en Authentication → Users con *Auto Confirm User*, y guardar sus contraseñas fuera del repositorio)

Si tu base ya existe, ejecuta solo lo que falte (`db/05` a `db/07` están descritos en [`db/README.md`](db/README.md)).

### 2. Variables de entorno

Cada carpeta trae un `.env.example` con la plantilla. Se copia a `.env` y se rellena con los valores reales de tu proyecto de Supabase. **Los `.env` están en `.gitignore`: nunca se suben al repositorio.**

`api/.env`:

| Variable | Qué es |
|---|---|
| `DATABASE_URL` | Cadena de conexión del **Session pooler** (Supabase → Connect). La conexión directa no sirve en redes sin IPv6 |
| `PORT` | Puerto de la API (`4200`) |
| `SUPABASE_URL` | URL del proyecto (`https://<ref>.supabase.co`) |
| `SUPABASE_KEY` | Clave **publishable** (pública) |
| `DB_SSL_CA_BASE64` | Opcional en local; obligatoria en producción. Certificado CA de Supabase en base64 para verificar la conexión a la base |

`web/.env`:

| Variable | Qué es |
|---|---|
| `VITE_SUPABASE_URL` | La misma URL del proyecto |
| `VITE_SUPABASE_KEY` | La misma clave **publishable** |
| `VITE_INACTIVIDAD_MINUTOS` | Opcional. Minutos sin actividad antes de cerrar la sesión (mínimo 2, por defecto 15) |

Nunca pongas una clave `service_role` o `sb_secret_` en la web ni en el repositorio. Las contraseñas de los usuarios de prueba y la de la base de datos se guardan fuera del repositorio.

## Cómo ejecutar

### Backend (`api/`)

```bash
cd api
npm install
npm run start:dev   # http://localhost:4200
npm test            # pruebas unitarias con Vitest (la base de datos se simula)
npm run test:e2e    # pruebas HTTP de los controladores (supertest)
```

### Frontend (`web/`)

```bash
cd web
npm install
npm run dev         # http://localhost:5173
npm run build       # compilación de producción
```

El frontend usa un proxy de Vite: las llamadas a `/api/*` van a `http://localhost:4200`, así que no hay problemas de CORS. La API debe estar corriendo para que la web funcione.

## API

Todas las rutas piden `Authorization: Bearer <token de Supabase>`. Sin sesión responden 401; con un rol que no corresponde, 403. Un `:id` que no es un entero responde 400 («Indica un identificador válido.») y superar 120 peticiones por minuto desde la misma IP responde 429 con el encabezado `Retry-After`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/auth/yo` | Cualquiera | Devuelve `id`, `nombre` y `rol` de quien tiene la sesión. La web lo usa para mostrar cada pantalla según el rol. |
| POST | `/recursos` | Propietario o coordinador | HU-01. Publica un recurso (`nombre` y `categoria` obligatorios). Queda "disponible" a nombre de quien tiene la sesión. Un body inválido responde 400 con la lista de errores. |
| GET | `/recursos` | Cualquiera | HU-02. Lista el catálogo. Filtros opcionales: `categoria`, `desde` y `hasta` (AAAA-MM-DD). Con fechas excluye recursos con préstamo confirmado en ese rango. No muestra recursos averiados ni retirados. |
| POST | `/recursos/:id/averias` | Cualquiera | HU-06. Reporta una avería de un recurso (`descripcion` obligatoria). El recurso pasa a "averiado" y deja de aparecer en el catálogo y de poder prestarse. El reporte queda a nombre de quien tiene la sesión (sale del token). Responde 400 si la descripción está vacía, en blanco o no es texto, o si la base rechaza el reporte; 404 si el recurso no existe. |
| GET | `/recursos/mantenimiento` | Coordinador | HU-11. Lista todos los recursos (también averiados y retirados) con su estado, para gestionar el mantenimiento. |
| PATCH | `/recursos/:id/retirar` | Coordinador | HU-11. Retira el recurso por mantenimiento: deja de aparecer en el catálogo y no acepta solicitudes nuevas; sus solicitudes pendientes o confirmadas pasan a "en espera por mantenimiento". Responde 400 si ya está retirado o si está averiado (primero se resuelve su orden de reparación); 403 si no eres coordinador; 404 si no existe. |
| PATCH | `/recursos/:id/reincorporar` | Coordinador | HU-11. El recurso vuelve a quedar "disponible" y sus solicitudes se reactivan con el estado que tenían. Responde 400 si el recurso no está retirado; 403 si no eres coordinador; 404 si no existe. |
| POST | `/solicitudes` | Solicitante | HU-03. Crea una solicitud de préstamo (`recursoId`, `inicio`, `fin`). Con fechas válidas queda "pendiente". El solicitante sale del token. Responde 400 si el fin es anterior al inicio, el inicio ya pasó, faltan fechas, son inválidas, el recurso está averiado o ya tienes una solicitud pendiente idéntica; 404 si el recurso no existe. |
| GET | `/solicitudes` | Solicitante | Lista las solicitudes de la persona con sesión. |
| GET | `/solicitudes/pendientes` | Propietario o coordinador | HU-04. Lista las solicitudes pendientes por decidir: el propietario ve las de sus recursos; el coordinador, todas. |
| PATCH | `/solicitudes/:id/aprobar` | Propietario del recurso o coordinador | HU-04. La solicitud queda "confirmada" y el recurso se bloquea en esas fechas. Responde 400 si se superpone con un préstamo confirmado (sigue pendiente), si el recurso está averiado o si ya no está pendiente; 403 si no eres el propietario ni el coordinador; 404 si no existe. |
| PATCH | `/solicitudes/:id/rechazar` | Propietario del recurso o coordinador | HU-04. La solicitud pasa a "rechazada". Mismos 400, 403 y 404 que aprobar. |
| GET | `/solicitudes/confirmadas` | Coordinador | HU-05. Lista los préstamos confirmados pendientes de devolución. Responde 403 si no eres coordinador. |
| PATCH | `/solicitudes/:id/devolucion` | Coordinador | HU-05. Registra la devolución de un préstamo confirmado: se guarda la fecha real de devolución y el recurso vuelve a quedar "disponible" y a aparecer en el catálogo. Si hay personas en lista de espera, la primera pasa a una solicitud "pendiente" (HU-07). Responde 400 si la solicitud no está confirmada o ya se devolvió; 403 si no eres coordinador; 404 si no existe. |
| POST | `/lista-espera` | Solicitante | HU-07. Se anota en la lista de espera de un recurso ocupado en esas fechas (`recursoId`, `inicio`, `fin`). El solicitante sale del token. Responde 400 si el recurso está libre en esas fechas (debe solicitarse directamente), si está averiado, si el fin es anterior al inicio o faltan fechas; 403 si no eres solicitante; 404 si no existe; 409 si ya estás anotado en esa lista para esas mismas fechas. |
| GET | `/lista-espera` | Solicitante | HU-07. Lista las entradas de lista de espera de la persona con sesión, con su estado: "en espera", "promovida" (pasó a solicitud pendiente) o "cancelada". |
| PATCH | `/lista-espera/:id/cancelar` | Solicitante | HU-07. Cancela una entrada en lista de espera propia. Responde 400 si no existe o ya no está en espera. |
| POST | `/ordenes-reparacion` | Coordinador | HU-08 (a). Abre una orden de reparación desde una avería (`averiaId`); nace "abierta". Responde 400 si falta la avería o el id no es válido; 403 si no eres coordinador; 404 si la avería no existe; 409 si esa avería ya tiene una orden. |
| GET | `/ordenes-reparacion` | Coordinador | HU-08. Lista las órdenes con el recurso, la descripción de la avería y su estado; primero las que siguen en curso. |
| GET | `/ordenes-reparacion/averias-sin-orden` | Coordinador | HU-08. Lista las averías reportadas que todavía no tienen orden de reparación. |
| PATCH | `/ordenes-reparacion/:id/estado` | Coordinador | HU-08 (b) y (c). Cambia el estado de la orden (`estado`: `en_reparacion` o `resuelta`). Solo permite abierta → en_reparacion → resuelta; al resolver, el recurso vuelve a quedar "disponible". Responde 400 si el estado no es válido o se salta un paso (por ejemplo, abierta → resuelta); 403 si no eres coordinador; 404 si la orden no existe. |
| GET | `/ordenes-reparacion/:id/historial` | Coordinador | HU-08 (d). Historial de la orden: estado anterior y nuevo, quién hizo el cambio y cuándo. Responde 403 si no eres coordinador; 404 si la orden no existe. |
| GET | `/impacto` | Coordinador | HU-10. Devuelve `prestamosCompletados`, `reparacionesResueltas` y `recursosReutilizados` (ceros si no hay datos). Responde 403 si no eres coordinador. |

## Seguridad

- El propietario de un recurso, el solicitante de un préstamo, quien reporta una avería, quien se anota en la lista de espera y quien abre o avanza una orden de reparación salen siempre del token, nunca del body.
- La web solo usa la clave pública de Supabase.
- **Roles:** `@Roles(...)` en cada controlador o ruta y un `RolesGuard` que va después de `AuthGuard`; ya no se repite la comprobación dentro de cada servicio. Los permisos se aplican también en la base de datos.
- Los permisos también se aplican en la base de datos (RLS), no solo en la API.
- La conexión a la base verifica el certificado de Supabase: si existe la variable `DB_SSL_CA_BASE64` (el CA de Supabase en base64, configurada en Lambda), `db.service.ts` usa `ssl: { ca, rejectUnauthorized: true }`. Sin esa variable (desarrollo local) cifra la conexión sin verificar el certificado, y en producción la API deja un aviso en el registro.
- **Sesión (web):** cierre automático tras 15 minutos de inactividad (`VITE_INACTIVIDAD_MINUTOS`), con aviso de un minuto y botón «Seguir conectado». La actividad se comparte entre pestañas y el cierre funciona aunque el equipo se suspenda. Si la API responde 401, la web cierra la sesión local.
- **Login (web):** botón para mostrar u ocultar la contraseña, aviso de Bloq Mayús, mensajes distintos para error de red y credenciales incorrectas, y una pausa de 30 s con cuenta regresiva tras 5 contraseñas incorrectas seguidas (Supabase también limita en el servidor).
- **API:** cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy`, `Strict-Transport-Security`, `Referrer-Policy`) y `Cache-Control: no-store`; sin `X-Powered-By`; cuerpo JSON de máximo 50 kB; límite de 120 peticiones por minuto por IP (en memoria, por instancia); ids de la URL validados.
- **Rendimiento:** el guard guarda 30 segundos el resultado token → usuario para no consultar a Supabase y a la base en cada petición (un token revocado puede seguir valiendo hasta ese tiempo); la base tiene tiempos límite de conexión, de consulta y de transacción; las peticiones de la web se cortan a los 20 s.
- Lo que falta (cabeceras en CloudFront, límite real con AWS WAF, MFA, contraseñas más largas en Supabase): [`docs/SEGURIDAD.md`](docs/SEGURIDAD.md).

## Tablero Kanban

<https://github.com/users/GabrielGL11/projects/1>

Columnas: Backlog, Por hacer, En desarrollo (WIP máx. 2), En revisión, Pruebas (WIP máx. 2) y Hecho. Cada historia es un issue del repositorio y aparece como tarjeta en el tablero.

### Backlog

Historias cargadas: HU-01 a HU-08, HU-10 y HU-11 (HU-09 se descartó como historia separada y quedó absorbida por HU-11).

| Incremento | Historias |
|---|---|
| 1 | HU-01, HU-02, HU-03 |
| 2 | HU-04, HU-05, HU-06, HU-11 |
| 3 | HU-07, HU-08, HU-10 |

### HU-05: Registrar devolución

**Historia:** como coordinador quiero registrar la devolución para que el recurso vuelva a estar disponible.

| Campo | Valor |
|---|---|
| Prioridad (MoSCoW) | Must |
| Estimación inicial | 3 puntos (se confirma con Planning Poker) |
| Dependencia | HU-04 |
| Incremento | 2 |

Criterios de aceptación:

- (a) Tras registrarla, el recurso aparece disponible en la búsqueda.
- (b) Se guarda la fecha real de devolución.

Evidencia: pull request #24 fusionado (issue #8), con la tarjeta en la columna Hecho del tablero. <!-- AGREGAR: commits del TDD (rojo/verde), número de pruebas Vitest y e2e, y la prueba manual en la web -->

### HU-06: Reportar avería

**Historia:** como solicitante quiero reportar una avería para que el recurso deje de prestarse.

| Campo | Valor |
|---|---|
| Prioridad (MoSCoW) | Must |
| Estimación inicial | 2 puntos (se confirma con Planning Poker) |
| Dependencia | HU-01 |
| Incremento | 2 |

Criterios de aceptación:

- (a) El reporte cambia el estado del recurso a "averiado".
- (b) Un recurso averiado no aparece en la búsqueda ni puede aprobarse.

Evidencia: commits `52f10c2` (pruebas en ROJO) y `14a022d` (implementación en VERDE) de la rama `feature/hu-06-reportar-averia`; Vitest con 81 pruebas unitarias y 18 e2e de la API aprobadas tras fusionar con `main`, y CI en verde; prueba manual en la web (el recurso queda averiado y desaparece del catálogo; al intentar aprobar una solicitud de un recurso averiado la web muestra «El recurso está averiado y no se puede aprobar», mientras que rechazarla y aprobar una solicitud de un recurso disponible siguen funcionando); en la base de datos, `aprobar_solicitud` rechaza recursos averiados y `db/04_tests.sql` cubre los criterios (a) y (b). Pull request: #23.

### HU-07: Lista de espera

**Historia:** como solicitante quiero anotarme en una lista de espera cuando el recurso esté ocupado para pedirlo cuando se libere.

| Campo | Valor |
|---|---|
| Prioridad (MoSCoW) | Should |
| Estimación inicial | 5 puntos (se confirma con Planning Poker) |
| Dependencia | HU-05 |
| Incremento | 3 |

Criterios de aceptación:

- (a) Con el recurso ocupado puedo anotarme.
- (b) Al liberarse, el primero de la lista pasa a "pendiente" y no se aprueba solo.

Evidencia: pull request #25 (issue #10), rama `feature/hu-07-lista-espera`. Prueba manual en la web con usuarios de prueba:

- (a) Con el recurso libre, la anotación se rechaza («El recurso está libre en esas fechas: solicítelo directamente»). Con «Probeta» ocupada por un préstamo confirmado (10 al 12/12/2026), dos solicitantes se anotan y quedan "En espera"; repetir la anotación se rechaza con el mensaje «Ya estás en la lista de espera de este recurso para esas fechas» (409, traducción del error 23505 en `db-errores.ts`).
- (b) Al registrar la devolución (coordinación), el primero de la lista pasa a "Promovida a pendiente" con una solicitud en estado pendiente y el segundo sigue "En espera". La solicitud solo queda confirmada cuando el propietario la aprueba.

Respaldo técnico: módulo `lista-espera` en la API con 9 pruebas unitarias (`lista-espera.pg.service.spec.ts`) y 4 pruebas e2e (`lista-espera.e2e-spec.ts`); 93 pruebas unitarias de la API en verde; interfaz web (`web/src/features/recursos/` y `features/espera/`) con formulario para anotarse desde el catálogo, visualización del estado ("En espera", "Promovida a pendiente", "Cancelada") y cancelación voluntaria; en la base de datos, `anotar_en_lista_espera` valida que el recurso esté ocupado en esas fechas, y `registrar_devolucion` llama a `promover_lista_espera`, que toma a la persona más antigua de la cola y crea su solicitud pendiente; `db/04_tests.sql` cubre los criterios (a) y (b).

La web no tiene pruebas automáticas, así que el TDD (rojo y verde) se aplicó a la API y la web se verificó a mano.

### HU-08: Orden de reparación

**Historia:** como coordinador quiero una orden de reparación con estados para seguir cada avería.

| Campo | Valor |
|---|---|
| Prioridad (MoSCoW) | Should |
| Estimación inicial | 5 puntos (se confirma con Planning Poker) |
| Dependencia | HU-06 |
| Incremento | 3 |

Criterios de aceptación:

- (a) La orden nace "abierta" desde una avería.
- (b) Solo permite abierta → en reparación → resuelta, sin saltar estados.
- (c) Al resolverse, el recurso vuelve a estar disponible.
- (d) Cada cambio de estado guarda la fecha y quién lo hizo.

Evidencia: pull request #26 (issue #11), rama `feature/hu-08-orden-reparacion`. Prueba manual en la web como coordinador:

- (a) Desde «Averías por atender», «Abrir orden» crea la orden n.º 6 de «Calculadora de prueba» en estado "Abierta", y la avería sale de la lista de pendientes.
- (b) La orden abierta solo ofrece «Iniciar reparación»; después pasa a "En reparación" y solo ofrece «Marcar como resuelta». La web nunca ofrece el salto de abierta a resuelta y la base de datos lo rechaza con «Transición no permitida» (`db/04_tests.sql`).
- (c) Mientras la orden está abierta o en reparación, el recurso no aparece en el catálogo; al marcarla como resuelta, «Calculadora de prueba» vuelve al catálogo como "Disponible".
- (d) El historial de la orden muestra los tres cambios (abierta, abierta → en reparación y en reparación → resuelta) con quién los hizo (Coordinación ReCircula) y la fecha y hora de cada uno.

Pruebas automáticas: `npm test` con 130 pruebas unitarias en verde (31 de órdenes de reparación), `npm run test:e2e` con 28 pruebas en verde (6 de órdenes de reparación) al cerrar la HU-08. Tras el refactor de roles (`@Roles` + `RolesGuard`, rama `refactor/api-web-ui`): 147 pruebas unitarias en 18 archivos (25 de órdenes de reparación, 7 de `roles.guard.spec.ts`), 31 pruebas e2e en 6 archivos y `npm run build` sin errores en `api/` y `web/` y `npm run build` sin errores; `db/04_tests.sql` ejecutado completo en Supabase.

Respaldo técnico: módulo `ordenes-reparacion` en la API (solo coordinador) con 25 pruebas unitarias (`ordenes-reparacion.pg.service.spec.ts`; el rol lo prueba `roles.guard.spec.ts`) y 6 pruebas e2e (`ordenes-reparacion.e2e-spec.ts`); `db-errores.spec.ts` comprueba que abrir una segunda orden para la misma avería responde 409; sección «Órdenes de reparación» (`web/src/features/ordenes/`) solo para el coordinador, con las averías por atender, el botón para abrir la orden, un botón por estado (Iniciar reparación, Marcar como resuelta) y el historial de cada orden; en la base de datos, `abrir_orden_reparacion` crea la orden "abierta", el trigger `trg_orden_validar` impide saltar estados, `trg_orden_historial` guarda quién y cuándo (historial inmutable) y deja el recurso "disponible" al resolver; `db/04_tests.sql` cubre los criterios (a), (b), (c) y (d).

### HU-10: Panel de impacto

**Historia:** como coordinador quiero un panel con préstamos completados, reparaciones y recursos reutilizados para medir el impacto.

| Campo | Valor |
|---|---|
| Prioridad (MoSCoW) | Could |
| Estimación inicial | 5 puntos (se confirma con Planning Poker) |
| Dependencia | HU-05, HU-08 |
| Incremento | 3 |

Criterios de aceptación:

- (a) Las cifras coinciden con los registros.
- (b) Sin datos, el panel muestra ceros y no falla.

Evidencia: issue #12. <!-- AGREGAR: número del pull request -->

La web muestra, solo al coordinador, el «Panel de impacto» con tres cifras: préstamos completados, reparaciones resueltas y recursos reutilizados. Consulta `GET /impacto`; mientras carga muestra «Cargando impacto…» y, si falla, un mensaje con el botón «Reintentar». Se actualiza al registrar una devolución y al resolver una orden de reparación.

- (a) La API lee la vista `v_panel_impacto`: cuenta las solicitudes `devuelta`, las órdenes `resuelta` y los recursos distintos con alguna solicitud `devuelta`. `db/04_tests.sql` compara las tres cifras con los registros. En la prueba visual con la cuenta de coordinación, el panel mostró 7 préstamos completados, 5 reparaciones resueltas y 4 recursos reutilizados, que son los datos de ese entorno.
- (b) Sin datos, la vista devuelve ceros (`count(*)`) y la API devuelve ceros también si no llega ninguna fila (prueba en `impacto.service.spec.ts`).
- Solo el coordinador: el solicitante y el propietario reciben 403 sin consultar la base (RNF-03). Lo aplica `@Roles('coordinador')` con `RolesGuard`, probado en `auth/roles.guard.spec.ts`.

Archivos: `db/01_schema.sql` (vista), `api/src/impacto/` (módulo, controlador y servicio con `impacto.service.spec.ts`, 3 pruebas), `web/src/api.ts` (`obtenerImpacto`) y `web/src/features/impacto/PanelImpacto.tsx` (panel).

### HU-11: Retirar recurso por mantenimiento

**Historia:** como coordinador quiero retirar temporalmente un recurso por mantenimiento para que no se preste mientras se repara.

| Campo | Valor |
|---|---|
| Prioridad (MoSCoW) | Must |
| Estimación inicial | 3 puntos (se confirma con Planning Poker) |
| Dependencia | HU-06 |
| Incremento | 2 |

Criterios de aceptación:

- (a) Un recurso retirado no aparece en la búsqueda ni acepta solicitudes nuevas.
- (b) Las solicitudes pendientes o confirmadas se conservan como "en espera por mantenimiento" y se reactivan al reincorporarlo.

Evidencia: pull request #28 (issue #13).

El coordinador ve la sección «Mantenimiento de recursos» con todos los recursos y su estado, y un botón por recurso: «Retirar por mantenimiento» o «Reincorporar».

- (a) Un recurso `retirado` no sale en `buscar_recursos` (catálogo) y el trigger `trg_solicitud_insert` rechaza solicitudes nuevas con «El recurso está retirado por mantenimiento y no acepta solicitudes»; `aprobar_solicitud` también lo rechaza.
- (b) `retirar_recurso` pasa las solicitudes pendientes y confirmadas a `en_espera_mantenimiento` guardando su estado anterior (`estado_previo`), y `reincorporar_recurso` las deja como estaban. En «Mis solicitudes» el solicitante las ve como «En espera por mantenimiento».
- Un recurso averiado no se puede retirar: primero se resuelve su orden de reparación (si no, al reincorporarlo quedaría disponible sin haberse reparado). Hoy lo aplican `retirar_recurso` (error 400 en la API) y el botón deshabilitado de la web. Para una base ya creada, ejecutar `db/07_correcciones.sql`.

Respaldo técnico: `api/src/recursos/` (rutas `GET /recursos/mantenimiento`, `PATCH /recursos/:id/retirar` y `PATCH /recursos/:id/reincorporar`, solo coordinador), pruebas en `recursos.pg.service.spec.ts` y `recursos.e2e-spec.ts`, y `db/04_tests.sql` (retiro, solicitudes conservadas y reactivadas, catálogo, y rechazo de retirar un recurso averiado).

## Trazabilidad: historia, pull request y prueba

Cada historia se integra mediante pull request revisado por un compañero del equipo.

| Historia | Pull requests | Pruebas que la respaldan |
|---|---|---|
| HU-01: Publicar recurso | #14, #16 y #17 (robustez, categorías únicas y pruebas de controlador) | `npm test` (Vitest) y `npm run test:e2e` (supertest) |
| HU-02: Consultar disponibilidad | #15 | `npm test` (Vitest) y `npm run test:e2e` (supertest) |
| HU-03: Solicitar préstamo | #18 | `npm test` (Vitest) y `npm run test:e2e` (supertest) |
| HU-04: Aprobar o rechazar | #22 (issue #7) | `npm test` y `npm run test:e2e`; desarrollada con TDD (rojo, verde, refactor) |
| HU-05: Registrar devolución | #24 (issue #8) | `npm test` (bloque «registrar devolución (HU-05)» de `solicitudes.pg.service.spec.ts`); `db/04_tests.sql` |
| HU-06: Reportar avería | #23 (issue #9) | `npm test` (4 pruebas en `recursos.averia.spec.ts`) y `npm run test:e2e` (`recursos.averias.e2e-spec.ts`) |
| HU-07: Lista de espera | #25 (issue #10) | `npm test` (9 pruebas en `lista-espera.pg.service.spec.ts`) y `npm run test:e2e` (4 pruebas en `lista-espera.e2e-spec.ts`); `db/04_tests.sql` |
| HU-08: Orden de reparación | #26 (issue #11) | `npm test` (25 pruebas en `ordenes-reparacion.pg.service.spec.ts`) y `npm run test:e2e` (6 pruebas en `ordenes-reparacion.e2e-spec.ts`); `db/04_tests.sql` |
| HU-10: Panel de impacto | Issue #12 <!-- AGREGAR: número del PR --> | `npm test` (3 pruebas en `impacto.service.spec.ts`); `db/04_tests.sql` |
| HU-11: Retirar recurso por mantenimiento | #28 (issue #13) | `npm test` (`recursos.pg.service.spec.ts`) y `npm run test:e2e` (`recursos.e2e-spec.ts`); `db/04_tests.sql` |

Las tres primeras historias se migraron después a Supabase, con login y vistas por rol, en la rama `feature/integracion-supabase`. Las reglas de la base de datos tienen sus propias pruebas en `db/04_tests.sql`.

HU-06 se desarrolló con TDD y el historial de la rama lo muestra en este orden:

1. `97af29c`: implementación original (`feat: report resource breakdown`).
2. `fc4f824`: se retira la implementación (`Revert`).
3. `52f10c2`: pruebas en ROJO (fallaban con `reportarAveria is not a function`).
4. `14a022d`: se restaura la implementación (`Reapply`), pruebas en VERDE y CI en verde.

Lista de pull requests: <https://github.com/GabrielGL11/Proyecto_ReCircula_Campus-Mas/pulls?q=is%3Apr+state%3Aclosed>

## Requisitos no funcionales

| ID | Requisito | Estado |
|---|---|---|
| RNF-01 | Accesibilidad básica: etiquetas visibles, contraste 4,5:1 y manejo por teclado | Formularios con etiquetas y alertas (`role="alert"`). Lighthouse (22/11/2026): login 100 y, con sesión de coordinación, 22/22 comprobaciones de accesibilidad superadas. Tras el rediseño (01/12/2026, escritorio, sesión de coordinación): accesibilidad 100 en modo claro y 100 en modo oscuro. Prueba con teclado: orden lógico, foco visible y «Aprobar» (HU-04) activable con Tab + Enter |
| RNF-02 | Errores comprensibles que conservan lo escrito | Pruebas de casos negativos de HU-03 (fechas, recurso averiado, recurso inexistente), de HU-06 (descripción vacía o inválida) y de HU-07 (recurso libre y anotación duplicada con mensaje claro) y de HU-08 (estado fuera del orden o salto de estados, orden duplicada); formularios que no borran lo escrito |
| RNF-03 | Control de acceso por rol | Roles aplicados en la API y en la base de datos; pruebas de que un rol no autorizado recibe 403 |

## Estrategia de ramas y flujo de trabajo

- `main` siempre está estable y desplegable. Está protegida: solo se cambia con pull request, con **1 aprobación de un compañero** y con los checks de CI en verde.
- Cada historia o arreglo va en una rama propia: `feature/<tema>`, `fix/<tema>` o `demo/<tema>`.
- Cada PR usa la plantilla (`.github/pull_request_template.md`): historia, criterio de aceptación y prueba que lo respalda.
- Al fusionar a `main` se despliega solo. Las versiones buenas se etiquetan (`v1.0.0`) para poder volver a ellas.

## Integración continua y despliegue

Dos workflows en `.github/workflows/`:

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `ci.yml` | Pull requests y push a cualquier rama que no sea `main` | Job `api`: `npm ci`, `npm test`, `npm run test:e2e`, `npm run build`. Job `web`: `npm ci` y `npm run build`. Job `secretos`: busca claves y `.env` en el repositorio |
| `deploy.yml` | Push a `main`, o manual con `ref` para volver a una versión anterior | Corre `ci.yml`; si pasa, compila `web/`, escanea el build, la publica en S3, refresca CloudFront y verifica la versión publicada con `scripts/smoke-test.sh`. Se omite mientras no exista la variable `S3_BUCKET` |

- Las pruebas de la API no necesitan la base de datos ni secretos.
- El acceso a AWS usa OIDC: no hay claves de AWS guardadas en GitHub. El único secreto es el ARN del rol (`AWS_ROLE_ARN`); lo demás son variables públicas.
- Cada despliegue publica `/version.json` con el commit, y el resumen de la ejecución muestra la versión anterior para poder volver a ella.
- Pasos de AWS, variables de GitHub y rollback: [`docs/DEPLOY-AWS.md`](docs/DEPLOY-AWS.md). Guion completo de la práctica: [`docs/PRACTICA-DEVOPS.md`](docs/PRACTICA-DEVOPS.md).
- La API (NestJS) se despliega aparte: S3 solo sirve la web. Corre como imagen de contenedor en AWS Lambda y hoy se actualiza a mano desde CloudShell (`docker build` y `push` a ECR, y *Deploy new image* en Lambda); ver [`docs/DEPLOY-API-AWS.md`](docs/DEPLOY-API-AWS.md).
- Con la variable `API_URL` (`https://<dominio>.cloudfront.net/api`), `smoke-test.sh` también comprueba la API: `GET /auth/yo` y `GET /recursos` sin sesión responden 401 en JSON.

## Equipo

- Alava Barcia José Gabriel
- Guaman Lucio Anthony Gabriel
- Salazar Gallo Scarlett Andreina
- Solorzano Zambrano Jordan Josue

## Estado

- [x] Repositorio y estructura `api/` y `web/`
- [x] Tablero Kanban público con 10 historias en Backlog
- [x] Proyectos base de NestJS y Vite + React funcionando
- [x] HU-01: publicar recurso (PR #14, #16 y #17 fusionados)
- [x] HU-02: consultar disponibilidad por categoría y fechas (PR #15 fusionado)
- [x] HU-03: solicitar préstamo (PR #18 fusionado)
- [x] HU-04: aprobar o rechazar solicitud (PR #22 fusionado)
- [x] HU-05: registrar devolución (PR #24 fusionado)
- [x] HU-06: reportar avería (PR #23 fusionado)
- [x] HU-07: lista de espera (PR #25 fusionado)
- [x] HU-08: orden de reparación (PR #26)
- [x] Base de datos en Supabase con reglas, permisos y pruebas (`db/`)
- [x] Login con Supabase Auth y vistas por rol
- [x] HU-01 a HU-08, HU-10 y HU-11 conectadas de punta a punta: web, API y base de datos
- [x] HU-10: panel de impacto (issue #12)
- [x] HU-11: retirar recurso por mantenimiento (PR #28)
- [x] Revisión de accesibilidad con Lighthouse (RNF-01)
- [x] Integración continua con GitHub Actions (`ci.yml`)
- [x] Despliegue de la web en AWS (S3 + CloudFront)
- [x] Despliegue de la API en AWS Lambda detrás de CloudFront (`/api/*`)
- [x] Automatizar el despliegue de la API en el pipeline (`deploy.yml`: imagen en ECR + Lambda)
- [x] Verificar el certificado de la base de datos (`ssl` en `db.service.ts`)
- [x] Login con contraseña visible a voluntad, avisos y pausa tras intentos fallidos
- [x] Cierre de sesión por inactividad en la web
- [x] Endurecimiento de la API: cabeceras, límite de peticiones, ids validados, caché del guard y tiempos límite en la base
- [x] API alineada con el curso de NestJS: validación de variables de entorno, filtro de excepciones e interceptor de registro conectados de forma global, y roles con `@Roles` + `RolesGuard`
- [x] Web reorganizada en componentes, hooks y una carpeta por función (`features/`); botones, etiquetas y mensajes unificados; diseño adaptable al móvil
- [x] Modo oscuro con botón en el login y el encabezado (recuerda la elección)
- [x] Más cuentas de demostración: `db/08_mas_cuentas.sql` (hay que crear los mismos correos en Supabase Authentication)
- [x] Volver a pasar Lighthouse tras el rediseño y el modo oscuro (accesibilidad 100 en modo claro y oscuro)
- [x] Probar la web en un móvil real
- [x] DTO de la API como clases con `class-validator` y `ValidationPipe` global