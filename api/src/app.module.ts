import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ExcepcionesFilter } from './common/excepciones.filter.js';
import { RegistroInterceptor } from './common/registro.interceptor.js';
import { validarEntorno } from './config/entorno.js';
import { DbModule } from './db/db.module.js';
import { RecursosModule } from './recursos/recursos.module.js';
import { SolicitudesModule } from './solicitudes/solicitudes.module.js';
import { ListaEsperaModule } from './lista-espera/lista-espera.module.js';
import { OrdenesReparacionModule } from './ordenes-reparacion/ordenes-reparacion.module.js';
import { ImpactoModule } from './impacto/impacto.module.js';

@Module({
  imports: [
    // Semana 7: si falta una variable obligatoria, la API no arranca y dice cuál.
    ConfigModule.forRoot({ isGlobal: true, validate: validarEntorno }),
    DbModule,
    AuthModule,
    RecursosModule,
    SolicitudesModule,
    ListaEsperaModule,
    OrdenesReparacionModule,
    ImpactoModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Semana 11: componentes transversales globales (antes existían pero no estaban conectados).
    { provide: APP_FILTER, useClass: ExcepcionesFilter },
    { provide: APP_INTERCEPTOR, useClass: RegistroInterceptor },
    // Semana 3: valida los DTO (clases con class-validator). `whitelist` descarta los campos que no están
    // declarados (por ejemplo, un `propietarioId` en el body) y `stopAtFirstError` da un mensaje por campo.
    { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, stopAtFirstError: true }) },
  ],
})
export class AppModule {}
