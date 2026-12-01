import { IsInt, IsString, ValidateIf } from 'class-validator';

import type { Rango } from '../recursos/rango.js';

// Ciclo de vida de la solicitud (coincide con la tabla solicitudes de la base):
// HU-03 la crea "pendiente"; HU-04, HU-05 y HU-11 harán el resto de transiciones.
export type EstadoSolicitud = 'pendiente' | 'confirmada' | 'rechazada' | 'devuelta' | 'en_espera_mantenimiento';

export interface Solicitud {
  id: number;
  recursoId: number;
  recursoNombre: string;
  solicitanteId: number;
  rango: Rango;
  estado: EstadoSolicitud;
  fechaDevolucionReal?: string;
}

// El solicitante NO viaja en el body: sale del token (RNF-03).
export class CrearSolicitudDto {
  @ValidateIf((o: CrearSolicitudDto) => o.recursoId !== undefined && o.recursoId !== null)
  @IsInt({ message: 'Elige el recurso que quieres solicitar.' })
  recursoId?: number;

  @ValidateIf((o: CrearSolicitudDto) => o.inicio !== undefined && o.inicio !== null && o.inicio !== '')
  @IsString({ message: 'La fecha de inicio no es válida (usa AAAA-MM-DD).' })
  inicio?: string;

  @ValidateIf((o: CrearSolicitudDto) => o.fin !== undefined && o.fin !== null && o.fin !== '')
  @IsString({ message: 'La fecha de fin no es válida (usa AAAA-MM-DD).' })
  fin?: string;
}
