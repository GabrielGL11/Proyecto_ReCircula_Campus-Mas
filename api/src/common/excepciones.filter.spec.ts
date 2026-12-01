import { BadRequestException, type ArgumentsHost } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ExcepcionesFilter } from './excepciones.filter.js';

function crearContexto() {
  const json = vi.fn();
  const res = { headersSent: false, status: vi.fn().mockReturnValue({ json }) };
  const req = { method: 'GET', path: '/recursos' };
  const host = { switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }) } as unknown as ArgumentsHost;
  return { host, res, json };
}

describe('ExcepcionesFilter', () => {
  const filtro = new ExcepcionesFilter();

  it('deja pasar las excepciones HTTP de Nest con su código y mensajes', () => {
    const { host, res, json } = crearContexto();
    filtro.catch(new BadRequestException(['El nombre es obligatorio.']), host);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ message: ['El nombre es obligatorio.'] }));
  });

  it('traduce un error crudo de Postgres que el servicio no tradujo', () => {
    const { host, res, json } = crearContexto();
    filtro.catch({ code: '23505', constraint: 'lista_espera_unica_idx' }, host);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ message: ['Ya estás en la lista de espera de este recurso para esas fechas.'] }),
    );
  });

  it('responde 400 en español cuando el JSON llega mal formado', () => {
    const { host, res, json } = crearContexto();
    filtro.catch(Object.assign(new SyntaxError('Unexpected token'), { status: 400 }), host);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      message: ['La petición no es válida. Revisa que el cuerpo sea JSON.'],
    });
  });

  it('un error inesperado responde 500 genérico sin filtrar el detalle', () => {
    const { host, res, json } = crearContexto();
    // Se silencia el registro del error esperado para no ensuciar la salida de las pruebas.
    vi.spyOn(filtro['log'], 'error').mockImplementation(() => undefined);
    filtro.catch(new Error('password authentication failed for user postgres'), host);
    expect(res.status).toHaveBeenCalledWith(500);
    const cuerpo = JSON.stringify(json.mock.calls[0][0]);
    expect(cuerpo).not.toContain('password');
  });

  it('no responde dos veces si la respuesta ya salió', () => {
    const { host, res } = crearContexto();
    res.headersSent = true;
    filtro.catch(new Error('x'), host);
    expect(res.status).not.toHaveBeenCalled();
  });
});
