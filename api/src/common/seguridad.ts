import type { NextFunction, Request, Response } from 'express';

// Cabeceras de seguridad básicas (lo esencial de "helmet", sin instalar nada).
// La API solo responde JSON, así que la política es muy estricta.
export function cabecerasSeguridad(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Cache-Control', 'no-store'); // las respuestas son datos personales: que ningún caché las guarde
  next();
}

// Límite de peticiones por IP en memoria (ventana fija). Frena abusos y bucles; si la API
// corre en varias instancias (Lambda), cada una cuenta por separado, así que es una defensa
// básica: para algo más fuerte usa AWS WAF o API Gateway.
export function limitarPeticiones(maximo = 120, ventanaMs = 60_000) {
  const contadores = new Map<string, { cuenta: number; reinicio: number }>();
  const MAX_CLAVES = 10_000; // evita que el propio mapa crezca sin límite

  return (req: Request, res: Response, next: NextFunction) => {
    const ahora = Date.now();
    const clave = req.ip ?? 'desconocida';
    let c = contadores.get(clave);

    if (!c || c.reinicio <= ahora) {
      if (contadores.size >= MAX_CLAVES) {
        for (const [k, v] of contadores) if (v.reinicio <= ahora) contadores.delete(k);
        if (contadores.size >= MAX_CLAVES) contadores.clear();
      }
      c = { cuenta: 0, reinicio: ahora + ventanaMs };
      contadores.set(clave, c);
    }

    if (++c.cuenta > maximo) {
      res.setHeader('Retry-After', String(Math.ceil((c.reinicio - ahora) / 1000)));
      res.status(429).json({ statusCode: 429, message: ['Demasiadas peticiones. Espera un momento e inténtalo de nuevo.'] });
      return;
    }
    next();
  };
}
