import { IsIn, IsString, ValidateIf } from 'class-validator';

export const CATEGORIAS = ['calculadora', 'cable', 'periferico', 'kit-laboratorio', 'otro'] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export function esCategoria(valor: unknown): valor is Categoria {
  return typeof valor === 'string' && (CATEGORIAS as readonly string[]).includes(valor);
}

export interface Recurso {
  id: number;
  nombre: string;
  categoria: Categoria;
  estado: 'disponible' | 'averiado';
  propietarioId: number;
}

// Lo que llega en el body del POST. Los campos son `unknown` porque el cliente
// puede mandar cualquier cosa (números, null, objetos...) y hay que validarlos.
// Clases con class-validator (curso, Semana 3): revisan el tipo de cada campo. Los campos vacíos o ausentes
// los dejan pasar a propósito (@ValidateIf): el servicio devuelve «es obligatorio» y revisa los espacios en blanco.
export class CrearRecursoDto {
  @ValidateIf((o: CrearRecursoDto) => o.nombre !== undefined && o.nombre !== null)
  @IsString({ message: 'El nombre debe ser texto.' })
  nombre?: unknown;

  @ValidateIf((o: CrearRecursoDto) => o.categoria !== undefined && o.categoria !== null && o.categoria !== '')
  @IsIn(CATEGORIAS, { message: 'La categoría no es válida.' })
  categoria?: unknown;

  // Sin decorador: con `whitelist` el pipe lo descarta. El propietario sale del token (RNF-03), nunca del body.
  propietarioId?: unknown;
}

export class ReportarAveriaDto {
  @ValidateIf((o: ReportarAveriaDto) => o.descripcion !== undefined && o.descripcion !== null)
  @IsString({ message: 'Describe la avería.' })
  descripcion?: unknown;
}

export interface Averia {
  id: number;
  recursoId: number;
  reportadaPor: number;
  descripcion: string;
  reportadaEn: Date;
}