# Seguridad y rendimiento: qué se hizo y qué falta

## Hecho
- **Cierre por inactividad (web):** aviso a 1 min del final y cierre de sesión a los 15 min (`VITE_INACTIVIDAD_MINUTOS`). Se comparte entre pestañas y funciona aunque el equipo se suspenda.
- **Login:** pausa de 30 s tras 5 contraseñas incorrectas; mensajes distintos para error de red y credenciales.
- **Web → API:** tiempo máximo de 20 s por petición; un 401 cierra la sesión local.
- **API:** cabeceras de seguridad, `Cache-Control: no-store`, límite de 120 peticiones/min por IP, cuerpo JSON máx. 50 kB, ids validados (400 en español).
- **Guard:** caché de 30 s token→usuario (menos llamadas a Supabase y a la base por petición).
- **Base de datos:** timeouts de conexión y de consulta, manejador de errores del pool y rollback seguro.

## Pendiente (requiere cambios fuera del código)
1. **Comprobar que `DB_SSL_CA_BASE64` sigue definido en Lambda** (ver `docs/DEPLOY-API-AWS.md`). Sin él, la API cifra pero no verifica el certificado de la base; en producción deja un aviso en el registro.
2. **Cabeceras en CloudFront** (Response headers policy) para la web: `Content-Security-Policy` (`connect-src 'self' https://*.supabase.co`), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Strict-Transport-Security`.
3. **Límite real de peticiones:** AWS WAF (rate-based rule); el de la API es por instancia.
4. **Supabase:** activar contraseñas mínimas de 10 caracteres y protección contra contraseñas filtradas; valorar MFA para el rol coordinador.
5. **Quitar `/auth/yo` o documentarlo** si la web lo usa para el rol (hoy está marcado como TEMPORAL).
6. **`npm audit`** en `api/` y `web/` de vez en cuando.