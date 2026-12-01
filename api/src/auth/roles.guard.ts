import { ForbiddenException, Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Rol, Usuario } from './auth.guard.js';
import { ROLES_CLAVE } from './roles.decorator.js';

const NOMBRE_ROL: Record<Rol, string> = {
  coordinador: 'el coordinador',
  propietario: 'un propietario',
  solicitante: 'un solicitante',
};

// Segundo guard: va DESPUÉS de AuthGuard (que deja el usuario en req.usuario) y comprueba que su rol
// esté entre los que pide @Roles. Así la regla vive en un solo sitio y no se repite dentro de cada servicio.
// La base de datos sigue comprobando los permisos por su cuenta (defensa en profundidad).
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Rol[] | undefined>(ROLES_CLAVE, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const usuario = contexto.switchToHttp().getRequest<{ usuario?: Usuario }>().usuario;
    if (usuario && roles.includes(usuario.rol)) return true;
    throw new ForbiddenException([`Solo ${roles.map((r) => NOMBRE_ROL[r]).join(' o ')} puede realizar esta acción.`]);
  }
}
