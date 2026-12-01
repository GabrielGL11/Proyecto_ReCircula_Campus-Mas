import { SetMetadata } from '@nestjs/common';
import type { Rol } from './auth.guard.js';

export const ROLES_CLAVE = 'roles';

// Autorización por rol (curso, Semana 10). Se pone en un controlador o en una ruta y RolesGuard
// lo lee:  @Roles('coordinador')  o  @Roles('propietario', 'coordinador').
// Sin @Roles cualquier persona con sesión puede entrar.
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_CLAVE, roles);
