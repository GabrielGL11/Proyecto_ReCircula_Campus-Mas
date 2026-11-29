import { BadRequestException, ParseIntPipe } from '@nestjs/common';

// Como ParseIntPipe, pero con el mensaje en español (la web muestra los mensajes tal cual).
export const IdValido = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException(['Indica un identificador válido.']),
});
