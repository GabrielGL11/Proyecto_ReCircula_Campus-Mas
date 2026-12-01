// Configuración por ambientes (curso, Semana 7): las variables de entorno se validan UNA vez, al arrancar.
// Si falta alguna, la API no levanta y el mensaje dice cuál (antes fallaba en la primera petición con login).
//
// Diferencia con el curso: aquí no hay TypeORM. La base es PostgreSQL de Supabase y se consulta con `pg`
// (ver db/db.service.ts), por eso la conexión viene en DATABASE_URL y el login en SUPABASE_URL/SUPABASE_KEY.
export const VARIABLES_OBLIGATORIAS = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_KEY'] as const;

export function validarEntorno(config: Record<string, unknown>): Record<string, unknown> {
  // Las pruebas (Vitest pone NODE_ENV=test) no usan base ni Supabase reales: se simulan.
  if (process.env.NODE_ENV === 'test') return config;

  const faltantes = VARIABLES_OBLIGATORIAS.filter((nombre) => {
    const valor = config[nombre];
    return typeof valor !== 'string' || valor.trim() === '';
  });
  if (faltantes.length > 0) {
    throw new Error(`Faltan variables de entorno obligatorias: ${faltantes.join(', ')}. Revisa api/.env.example.`);
  }

  const puerto = config.PORT;
  if (puerto !== undefined && puerto !== '') {
    const numero = Number(puerto);
    if (!Number.isInteger(numero) || numero < 1 || numero > 65535) {
      throw new Error('PORT debe ser un número entero entre 1 y 65535.');
    }
  }
  return config;
}
