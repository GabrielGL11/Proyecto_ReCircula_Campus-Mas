import { listarHistorialOrden, type CambioEstadoOrden } from '../../api.ts'
import { useDatos } from '../../hooks/useDatos.ts'
import { formatoFechaHora } from '../../utils/formato.ts'
import { ETIQUETA_ORDEN } from './estados.ts'

// HU-08 (d): quién cambió cada estado de la orden y cuándo. Se recarga cuando la orden avanza.
export default function HistorialOrden({ ordenId }: { ordenId: number }) {
  const { datos, cargando, error } = useDatos<CambioEstadoOrden[]>(
    'ordenes',
    () => listarHistorialOrden(ordenId),
    [],
    String(ordenId),
  )

  return (
    <div className="historial">
      {error ? (
        <p role="alert" className="mensaje error">
          No se pudo cargar el historial.
        </p>
      ) : cargando ? (
        <p role="status">Cargando historial…</p>
      ) : (
        <ol>
          {datos.map((c) => (
            <li key={c.id}>
              {c.estadoAnterior === null
                ? `Orden abierta (${ETIQUETA_ORDEN[c.estadoNuevo]})`
                : `${ETIQUETA_ORDEN[c.estadoAnterior]} → ${ETIQUETA_ORDEN[c.estadoNuevo]}`}{' '}
              · {c.cambiadoPorNombre} · {formatoFechaHora(c.cambiadoEn)}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
