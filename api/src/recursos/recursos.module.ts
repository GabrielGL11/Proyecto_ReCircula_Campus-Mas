import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RecursosController } from './recursos.controller.js';
import { RecursosPgService } from './recursos.pg.service.js';
import { RecursosService } from './recursos.service.js';

@Module({
  imports: [AuthModule],
  controllers: [RecursosController],
  // RecursosService (en memoria) solo se usa en pruebas; la API responde con RecursosPgService.
  providers: [RecursosService, RecursosPgService],
  exports: [RecursosService, RecursosPgService],
})
export class RecursosModule {}
