import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard, type Usuario } from './auth.guard.js';
import { UsuarioActual } from './usuario.decorator.js';

// GET /auth/yo devuelve quién eres (id, nombre y rol). La web lo usa para decidir qué secciones mostrar.
@Controller('auth')
@UseGuards(AuthGuard)
export class AuthController {
  @Get('yo')
  yo(@UsuarioActual() usuario: Usuario) {
    return usuario;
  }
}
