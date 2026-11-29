import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { cabecerasSeguridad, limitarPeticiones } from './common/seguridad.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false, // se activa abajo con un tamaño máximo
  });

  app.disable('x-powered-by'); // no anunciar que es Express
  app.set('trust proxy', 1); // detrás de CloudFront / Lambda, req.ip es la IP real de la persona
  app.useBodyParser('json', { limit: '50kb' }); // las peticiones solo llevan unos pocos campos
  app.use(cabecerasSeguridad);
  app.use(limitarPeticiones());
  app.enableShutdownHooks(); // cierra el pool de la base al apagar

  await app.listen(process.env.PORT ?? 4200);
}
await bootstrap();
