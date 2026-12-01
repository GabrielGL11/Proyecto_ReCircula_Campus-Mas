import { NotFoundException, type CallHandler, type ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { RegistroInterceptor } from './registro.interceptor.js';

function contexto(url = '/recursos?desde=2026-11-20') {
  const req = { method: 'GET', originalUrl: url, usuario: { id: 4 } };
  const res = { statusCode: 200 };
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ExecutionContext;
}

describe('RegistroInterceptor', () => {
  it('registra método, ruta sin query, código y usuario, y devuelve la respuesta intacta', async () => {
    const interceptor = new RegistroInterceptor();
    const log = vi.spyOn(interceptor['log'], 'log').mockImplementation(() => undefined);
    const siguiente: CallHandler = { handle: () => of({ ok: true }) };

    await expect(lastValueFrom(interceptor.intercept(contexto(), siguiente))).resolves.toEqual({ ok: true });

    const linea = String(log.mock.calls[0][0]);
    expect(linea).toMatch(/^GET \/recursos 200 \d+ms usuario=4$/);
    expect(linea).not.toContain('desde');
  });

  it('registra los errores HTTP con su código y los vuelve a lanzar', async () => {
    const interceptor = new RegistroInterceptor();
    const warn = vi.spyOn(interceptor['log'], 'warn').mockImplementation(() => undefined);
    const siguiente: CallHandler = { handle: () => throwError(() => new NotFoundException()) };

    await expect(lastValueFrom(interceptor.intercept(contexto(), siguiente))).rejects.toBeInstanceOf(NotFoundException);
    expect(String(warn.mock.calls[0][0])).toContain(' 404 ');
  });
});
