import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ImpactoService } from './impacto.service.js';

// RNF-03: el panel de impacto es solo del coordinador.
@Controller('impacto')
@UseGuards(AuthGuard, RolesGuard)
@Roles('coordinador')
export class ImpactoController {
  constructor(@Inject(ImpactoService) private readonly impacto: ImpactoService) {}

  @Get()
  obtener() {
    return this.impacto.obtener();
  }
}
