import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import type { Usuario } from './auth.guard.js';
import { ROLES_CLAVE, Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

const coordinacion: Usuario = { id: 5, nombre: 'Coordinación', rol: 'coordinador' };
const carlos: Usuario = { id: 2, nombre: 'Carlos Vaca', rol: 'propietario' };
const ana: Usuario = { id: 4, nombre: 'Ana Loor', rol: 'solicitante' };

// Controlador de ejemplo: la clase pide coordinador y una ruta lo amplía a propietario.
@Roles('coordinador')
class Ejemplo {
  @Roles('propietario', 'coordinador')
  publicar() {}
  soloClase() {}
}
@Roles()
class SinRestriccion {
  libre() {}
}

function contexto(clase: new () => object, metodo: string, usuario?: Usuario) {
  return {
    getHandler: () => (clase.prototype as Record<string, () => void>)[metodo],
    getClass: () => clase,
    switchToHttp: () => ({ getRequest: () => ({ usuario }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard (RNF-03)', () => {
  const guard = new RolesGuard(new Reflector());

  it('guarda los roles con @Roles', () => {
    expect(Reflect.getMetadata(ROLES_CLAVE, Ejemplo)).toEqual(['coordinador']);
  });

  it('deja pasar a un rol permitido', () => {
    expect(guard.canActivate(contexto(Ejemplo, 'soloClase', coordinacion))).toBe(true);
  });

  it('lo que pide la ruta manda sobre lo que pide la clase', () => {
    expect(guard.canActivate(contexto(Ejemplo, 'publicar', carlos))).toBe(true);
  });

  it.each([
    ['solicitante', ana],
    ['propietario', carlos],
  ])('el %s recibe 403 en una ruta solo del coordinador', (_rol, usuario) => {
    expect(() => guard.canActivate(contexto(Ejemplo, 'soloClase', usuario))).toThrow(ForbiddenException);
  });

  it('sin usuario en la petición responde 403', () => {
    expect(() => guard.canActivate(contexto(Ejemplo, 'soloClase'))).toThrow(ForbiddenException);
  });

  it('sin roles pedidos deja pasar a cualquiera', () => {
    expect(guard.canActivate(contexto(SinRestriccion, 'libre', ana))).toBe(true);
  });
});
