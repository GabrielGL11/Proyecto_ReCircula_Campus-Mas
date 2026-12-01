# ReCircula Campus: API

Backend de ReCircula Campus: **NestJS 12** (ESM, TypeScript) + **PostgreSQL de Supabase** con el cliente `pg` + **Vitest**.
Valida el login de Supabase, aplica los permisos por rol y delega las reglas de negocio en la base de datos (`../db/`).

La lista completa de rutas, roles y respuestas está en el [README de la raíz](../README.md#api).

## Cómo ejecutarla

```bash
cd api
cp .env.example .env     # y rellena los valores (ver tabla)
npm install
npm run start:dev        # http://localhost:4200
npm test                 # pruebas unitarias (la base y Supabase se simulan)
npm run test:e2e         # pruebas HTTP de los controladores (supertest)
npm run build            # compilación de producción (dist/)
npm run lint             # oxlint con reglas de tipos
```

| Variable | Obligatoria | Qué es |
|---|---|---|
| `DATABASE_URL` | Sí | Cadena de conexión del *Session pooler* de Supabase |
| `SUPABASE_URL` | Sí | URL del proyecto (`https://<ref>.supabase.co`) |
| `SUPABASE_KEY` | Sí | Clave **publishable** (pública) |
| `PORT` | No | Puerto (por defecto `4200`) |
| `DB_SSL_CA_BASE64` | En producción | CA de Supabase en base64 para verificar el certificado de la base |

Si falta una variable obligatoria **la API no arranca** y el error dice cuál (`src/config/entorno.ts`, conectado con `ConfigModule.forRoot({ validate })`).

## Estructura

```text
src/
├── main.ts                  # arranque: cabeceras de seguridad, límite de peticiones, tamaño del body
├── app.module.ts            # módulos + configuración validada + filtro e interceptor globales
├── config/                  # validación de variables de entorno (Semana 7 del curso)
├── common/                  # componentes transversales (Semana 11)
│   ├── excepciones.filter.ts    # TODA respuesta de error sale como { statusCode, message: string[] }
│   ├── registro.interceptor.ts  # una línea de registro por petición (método, ruta, código, ms, usuario)
│   ├── seguridad.ts             # cabeceras de seguridad y límite de 120 peticiones/min por IP
│   └── id-valido.ts             # ParseIntPipe con mensaje en español
├── auth/                    # autenticación y autorización (Semanas 8 a 10)
│   ├── auth.guard.ts            # valida el token de Supabase y deja el usuario en req.usuario
│   ├── roles.decorator.ts       # @Roles('coordinador')
│   ├── roles.guard.ts           # comprueba el rol pedido por @Roles
│   └── usuario.decorator.ts     # @UsuarioActual()
├── db/                      # DbService (pool de pg, transacciones "como actor") y traducción de errores
├── recursos/                # HU-01, HU-02, HU-06 y HU-11
├── solicitudes/             # HU-03, HU-04 y HU-05
├── lista-espera/            # HU-07
├── ordenes-reparacion/      # HU-08
└── impacto/                 # HU-10
test/                        # pruebas e2e por módulo (supertest)
```

Cada módulo sigue la misma forma: `*.module.ts`, `*.controller.ts` (solo HTTP: rutas, `@Roles`, parámetros), `*.pg.service.ts` (validación y SQL), tipos y DTO en un archivo con el nombre del módulo, y sus pruebas `*.spec.ts`.

## Qué le pasa a una petición

```text
petición ─► cabeceras de seguridad ─► límite de peticiones ─► AuthGuard ─► RolesGuard
         ─► RegistroInterceptor ─► ParseIntPipe (IdValido) ─► controlador ─► servicio ─► DbService ─► Supabase
error en cualquier punto ─► ExcepcionesFilter ─► { statusCode, message: string[] }
```

- **`AuthGuard`** comprueba el token y busca al usuario; **`RolesGuard`** lee `@Roles(...)` del controlador o de la ruta y responde 403 si el rol no corresponde. La regla vive en un solo sitio en vez de repetirse dentro de cada servicio. La base de datos vuelve a comprobar los permisos (RLS y funciones), así que son dos capas.
- **`RegistroInterceptor`** nunca guarda la *query* ni cabeceras, para no dejar fechas filtradas ni el token en los registros.
- **`ExcepcionesFilter`** traduce los errores crudos de Postgres (`23505` → 409, `23514` → 400…) y oculta el detalle de los errores inesperados (500).

## Diferencias con el curso de NestJS (CourseHub API)

El curso usa PostgreSQL con **TypeORM**; este proyecto usa **PostgreSQL de Supabase** y consulta con SQL (`pg`). Por eso:

| Tema del curso | Aquí |
|---|---|
| Entidades y repositorios de TypeORM (Semanas 4 a 6) | Tablas, funciones y *triggers* en `../db/*.sql`; los servicios `*.pg.service.ts` llaman a esas funciones con SQL parametrizado |
| `TypeOrmModule.forRootAsync` (Semana 7) | `DbService` crea el `pg.Pool` con `ConfigService`; las variables se validan al arrancar |
| Registro y login propios con JWT (Semanas 8 y 9) | El login lo hace **Supabase Auth**; `AuthGuard` valida su token |
| Guards de roles (Semana 10) | `@Roles()` + `RolesGuard` |
| Filtros, interceptores y arquitectura en capas (Semana 11) | `common/` (filtro e interceptor globales) y controlador → servicio → base |
| `class-validator` en los DTO (Semana 3) | Los DTO son clases con decoradores de `class-validator` (`@IsString`, `@IsInt`, `@IsIn`) y un `ValidationPipe` global (`APP_PIPE` en `app.module.ts`, con `whitelist` y `stopAtFirstError`) que revisa el tipo de cada campo. Las reglas de negocio (campos vacíos, fechas en orden, no empezar en el pasado) siguen en funciones puras (`validar.ts`) dentro de los servicios, como segunda barrera. Las clases se prueban en `src/common/dto.spec.ts` |

## Pruebas

- **Unitarias (`npm test`)**: servicios con una base falsa (se comprueba el SQL y los parámetros), guards, filtro, interceptor y validaciones.
- **e2e (`npm run test:e2e`)**: levantan `AppModule` completo, sustituyen `AuthGuard` y el servicio de la base, y prueban rutas, códigos HTTP y que el usuario del token llegue al servicio.
- No necesitan base de datos ni secretos (`NODE_ENV=test` desactiva la validación de variables).
- Los decoradores de Nest usan `@Inject(Clase)` explícito porque Vitest (esbuild) no emite metadatos de tipos.

## Despliegue

Se empaqueta con el `Dockerfile` y corre en AWS Lambda detrás de CloudFront: [`../docs/DEPLOY-API-AWS.md`](../docs/DEPLOY-API-AWS.md).
