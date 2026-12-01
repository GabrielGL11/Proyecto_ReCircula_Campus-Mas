import { IsInt, IsString, ValidateIf } from 'class-validator';

export type EstadoEspera = 'en_espera' | 'promovida' | 'cancelada';

export interface EntradaEspera {
  id: number;
  recursoId: number;
  recursoNombre: string;
  solicitanteId: number;
  rango: { inicio: string; fin: string };
  estado: EstadoEspera;
  solicitudId?: number | null;
  creadoEn: string;
}

export class CrearEsperaDto {
  @ValidateIf((o: CrearEsperaDto) => o.recursoId !== undefined && o.recursoId !== null)
  @IsInt({ message: 'Elige el recurso que quieres solicitar.' })
  recursoId?: number;

  @ValidateIf((o: CrearEsperaDto) => o.inicio !== undefined && o.inicio !== null && o.inicio !== '')
  @IsString({ message: 'La fecha de inicio no es válida (usa AAAA-MM-DD).' })
  inicio?: string;

  @ValidateIf((o: CrearEsperaDto) => o.fin !== undefined && o.fin !== null && o.fin !== '')
  @IsString({ message: 'La fecha de fin no es válida (usa AAAA-MM-DD).' })
  fin?: string;
}
