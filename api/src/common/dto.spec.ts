import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CrearRecursoDto, ReportarAveriaDto } from '../recursos/recurso.js';
import { CrearSolicitudDto } from '../solicitudes/solicitud.js';
import { CrearEsperaDto } from '../lista-espera/lista-espera.js';
import { AbrirOrdenDto, AvanzarOrdenDto } from '../ordenes-reparacion/orden-reparacion.js';

// Prueba las clases directamente (sin Nest): Vitest no emite los metadatos que el pipe necesita para leer
// el tipo del parámetro, así que aquí se comprueba lo que declaran los decoradores.
async function mensajes<T extends object>(clase: new () => T, datos: object): Promise<string[]> {
  const errores = await validate(plainToInstance(clase, datos), { whitelist: true, stopAtFirstError: true });
  return errores.flatMap((e) => Object.values(e.constraints ?? {}));
}

describe('DTO con class-validator', () => {
  it('un recurso válido, o con campos ausentes o vacíos, pasa (el servicio decide el resto)', async () => {
    expect(await mensajes(CrearRecursoDto, { nombre: 'Calculadora', categoria: 'calculadora' })).toEqual([]);
    expect(await mensajes(CrearRecursoDto, {})).toEqual([]);
    expect(await mensajes(CrearRecursoDto, { nombre: '', categoria: '' })).toEqual([]);
  });

  it('rechaza un nombre que no es texto y una categoría desconocida', async () => {
    expect(await mensajes(CrearRecursoDto, { nombre: 123 })).toEqual(['El nombre debe ser texto.']);
    expect(await mensajes(CrearRecursoDto, { categoria: 'zapatos' })).toEqual(['La categoría no es válida.']);
  });

  it('rechaza una descripción de avería que no es texto', async () => {
    expect(await mensajes(ReportarAveriaDto, { descripcion: 5 })).toEqual(['Describe la avería.']);
    expect(await mensajes(ReportarAveriaDto, { descripcion: 'No enciende' })).toEqual([]);
  });

  it('solicitudes y lista de espera: recurso entero y fechas en texto', async () => {
    const ok = { recursoId: 1, inicio: '2030-01-01', fin: '2030-01-02' };
    expect(await mensajes(CrearSolicitudDto, ok)).toEqual([]);
    expect(await mensajes(CrearEsperaDto, ok)).toEqual([]);
    expect(await mensajes(CrearSolicitudDto, { ...ok, recursoId: 'uno' })).toEqual(['Elige el recurso que quieres solicitar.']);
    expect(await mensajes(CrearEsperaDto, { ...ok, inicio: 20300101 })).toEqual(['La fecha de inicio no es válida (usa AAAA-MM-DD).']);
  });

  it('órdenes de reparación: averiaId entero y estado en texto', async () => {
    expect(await mensajes(AbrirOrdenDto, { averiaId: 3 })).toEqual([]);
    expect(await mensajes(AbrirOrdenDto, { averiaId: 'x' })).toEqual(['Indica la avería de la que nace la orden.']);
    expect(await mensajes(AvanzarOrdenDto, { estado: 7 })).toEqual(['Indica un estado válido: abierta, en_reparacion o resuelta.']);
  });
});
