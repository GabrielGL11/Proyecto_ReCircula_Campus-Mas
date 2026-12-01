import type { EstadoOrden } from '../../api.ts'

export const ETIQUETA_ORDEN: Record<EstadoOrden, string> = {
  abierta: 'Abierta',
  en_reparacion: 'En reparación',
  resuelta: 'Resuelta',
}
