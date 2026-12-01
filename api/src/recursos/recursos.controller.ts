import { Body, Controller, Get, Inject, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IdValido } from '../common/id-valido.js';
import { AuthGuard, type Usuario } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { UsuarioActual } from '../auth/usuario.decorator.js';
import type { CrearRecursoDto, ReportarAveriaDto } from './recurso.js';
import { RecursosPgService } from './recursos.pg.service.js';

@Controller('recursos')
@UseGuards(AuthGuard, RolesGuard)
export class RecursosController {
  constructor(@Inject(RecursosPgService) private readonly recursos: RecursosPgService) {}

  // POST /recursos  { nombre, categoria }   (el propietario sale del token)
  @Post()
  @Roles('propietario', 'coordinador')
  crear(@Body() datos: CrearRecursoDto, @UsuarioActual() usuario: Usuario) {
    return this.recursos.crear(datos, usuario);
  }

  // GET /recursos?categoria=cable&desde=2026-11-20&hasta=2026-11-22
  @Get()
  listar(
    @Query('categoria') categoria?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.recursos.listar({ categoria, desde, hasta });
  }

  @Get('mantenimiento')
  @Roles('coordinador')
  listarParaMantenimiento(@UsuarioActual() usuario: Usuario) {
    return this.recursos.listarParaMantenimiento(usuario);
  }

  @Patch(':id/retirar')
  @Roles('coordinador')
  retirar(@Param('id', IdValido) id: number, @UsuarioActual() usuario: Usuario) {
    return this.recursos.cambiarMantenimiento(id, 'retirar', usuario);
  }

  @Patch(':id/reincorporar')
  @Roles('coordinador')
  reincorporar(@Param('id', IdValido) id: number, @UsuarioActual() usuario: Usuario) {
    return this.recursos.cambiarMantenimiento(id, 'reincorporar', usuario);
  }

  @Post(':id/averias')
  reportarAveria(
    @Param('id', IdValido) id: number,
    @Body() datos: ReportarAveriaDto,
    @UsuarioActual() usuario: Usuario,
  ) {
    return this.recursos.reportarAveria(id, datos, usuario);
  }
}
