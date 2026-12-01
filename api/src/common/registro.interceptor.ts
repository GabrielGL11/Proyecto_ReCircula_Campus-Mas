import {
  HttpException,
  Injectable,
  Logger,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { tap, type Observable } from 'rxjs';

// Interceptor global (curso, Semana 11: registro de solicitudes).
// Una línea por petición: método, ruta, código, duración y quién la hizo. Solo la ruta, sin la
// query ni cabeceras, para no guardar fechas filtradas ni el token en los registros.
@Injectable()
export class RegistroInterceptor implements NestInterceptor {
  private readonly log = new Logger('HTTP');

  intercept(contexto: ExecutionContext, siguiente: CallHandler): Observable<unknown> {
    if (contexto.getType() !== 'http') return siguiente.handle();
    const http = contexto.switchToHttp();
    const req = http.getRequest<Request & { usuario?: { id: number } }>();
    const res = http.getResponse<Response>();
    const inicio = Date.now();

    const registrar = (estado: number) => {
      const quien = req.usuario ? ` usuario=${req.usuario.id}` : '';
      const linea = `${req.method} ${req.originalUrl.split('?')[0]} ${estado} ${Date.now() - inicio}ms${quien}`;
      if (estado >= 500) this.log.error(linea);
      else if (estado >= 400) this.log.warn(linea);
      else this.log.log(linea);
    };

    return siguiente.handle().pipe(
      tap({
        next: () => registrar(res.statusCode),
        error: (error: unknown) => registrar(error instanceof HttpException ? error.getStatus() : 500),
      }),
    );
  }
}
