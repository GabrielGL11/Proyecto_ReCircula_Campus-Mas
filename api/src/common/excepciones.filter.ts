import { Catch, HttpException, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import { traducirErrorDb } from '../db/db-errores.js';

// Mensajes en español para los errores que lanza Express antes de llegar a un controlador
// (JSON mal formado, cuerpo demasiado grande...). La web muestra los mensajes tal cual.
const MENSAJES_HTTP: Record<number, string> = {
  400: 'La petición no es válida. Revisa que el cuerpo sea JSON.',
  413: 'La petición es demasiado grande.',
};

// Filtro global de excepciones (curso, Semana 11: manejo de errores centralizado).
// Garantiza que TODA respuesta de error tenga la forma { statusCode, message: string[] } y que
// un error inesperado (caída de la base, bug) se registre completo pero NUNCA muestre detalles a quien llama.
@Catch()
export class ExcepcionesFilter implements ExceptionFilter {
  private readonly log = new Logger('Excepciones');

  catch(excepcion: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    if (res.headersSent) return;

    // Red de seguridad: si un servicio dejó pasar un error crudo de Postgres, se traduce igual que en db-errores.ts.
    const error = traducirErrorDb(excepcion);

    if (error instanceof HttpException) {
      const estado = error.getStatus();
      const cuerpo = error.getResponse();
      res.status(estado).json(typeof cuerpo === 'string' ? { statusCode: estado, message: [cuerpo] } : cuerpo);
      return;
    }

    // Errores de Express/body-parser (traen status 4xx): son culpa de la petición, no del servidor.
    const estadoExpress = (error as { status?: unknown; statusCode?: unknown } | null)?.status
      ?? (error as { statusCode?: unknown } | null)?.statusCode;
    if (typeof estadoExpress === 'number' && estadoExpress >= 400 && estadoExpress < 500) {
      res.status(estadoExpress).json({
        statusCode: estadoExpress,
        message: [MENSAJES_HTTP[estadoExpress] ?? 'La petición no es válida.'],
      });
      return;
    }

    const req = http.getRequest<Request>();
    const detalle = error instanceof Error ? (error.stack ?? error.message) : String(error);
    this.log.error(`${req.method} ${req.path}: ${detalle}`);
    res.status(500).json({ statusCode: 500, message: ['Ocurrió un error en el servidor. Inténtalo de nuevo en unos minutos.'] });
  }
}
