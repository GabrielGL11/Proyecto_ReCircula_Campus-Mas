import { useState } from 'react'
import {
  abrirOrden,
  avanzarOrden,
  listarAveriasSinOrden,
  listarOrdenes,
  type AveriaSinOrden,
  type EstadoOrden,
  type OrdenReparacion,
} from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import Carga from '../../components/Carga.tsx'
import { Estado, Fila, Lista, Vacio } from '../../components/Lista.tsx'
import { ErroresLista, MensajeOk } from '../../components/Mensajes.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useDatos } from '../../hooks/useDatos.ts'
import { useRefresco } from '../../hooks/refresco.tsx'
import { formatoFechaHora } from '../../utils/formato.ts'
import HistorialOrden from './HistorialOrden.tsx'
import { ETIQUETA_ORDEN } from './estados.ts'

// HU-08: la orden solo avanza abierta → en reparación → resuelta, así que cada estado tiene un único "siguiente".
const SIGUIENTE_ORDEN: Record<EstadoOrden, { estado: EstadoOrden; boton: string } | null> = {
  abierta: { estado: 'en_reparacion', boton: 'Iniciar reparación' },
  en_reparacion: { estado: 'resuelta', boton: 'Marcar como resuelta' },
  resuelta: null,
}

interface Datos {
  ordenes: OrdenReparacion[]
  averias: AveriaSinOrden[]
}

const cargarTodo = async (): Promise<Datos> => {
  const [ordenes, averias] = await Promise.all([listarOrdenes(), listarAveriasSinOrden()])
  return { ordenes, averias }
}

// HU-08 (solo coordinador): abrir órdenes desde las averías, avanzarlas y ver su historial.
export default function OrdenesReparacion() {
  const { refrescar } = useRefresco()
  const { datos, cargando, error, recargar } = useDatos<Datos>('ordenes', cargarTodo, { ordenes: [], averias: [] })
  const [historialAbierto, setHistorialAbierto] = useState<number | null>(null)
  const { ocupado, errores, mensaje, ejecutar } = useAccion()

  // (a) La orden nace "abierta" desde una avería reportada.
  const abrirOrdenDe = (averia: AveriaSinOrden) =>
    ejecutar(async () => {
      const orden = await abrirOrden(averia.id)
      refrescar('ordenes')
      return `Orden n.º ${orden.id} abierta para «${averia.recursoNombre}».`
    }, 'No se pudo abrir la orden de reparación.')

  // (b), (c) y (d) Un solo paso a la vez; al resolver, el recurso vuelve al catálogo.
  const avanzar = (orden: OrdenReparacion, nuevo: EstadoOrden) =>
    ejecutar(async () => {
      await avanzarOrden(orden.id, nuevo)
      refrescar('ordenes', 'mantenimiento', 'catalogo')
      if (nuevo === 'resuelta') {
        refrescar('impacto')
        return `Orden n.º ${orden.id} resuelta: «${orden.recursoNombre}» vuelve a estar disponible.`
      }
      return `Orden n.º ${orden.id} de «${orden.recursoNombre}»: ${ETIQUETA_ORDEN[nuevo].toLowerCase()}.`
    }, 'No se pudo cambiar el estado de la orden.')

  return (
    <Seccion id="titulo-ordenes" titulo="Órdenes de reparación">
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando órdenes…"
        textoError="No se pudieron cargar las órdenes de reparación."
        onReintentar={() => void recargar()}
      />

      {!cargando && !error && (
        <>
          <h3 id="titulo-averias-sin-orden">Averías por atender</h3>
          {datos.averias.length === 0 ? (
            <Vacio>No hay averías sin orden de reparación.</Vacio>
          ) : (
            <Lista etiqueta="titulo-averias-sin-orden">
              {datos.averias.map((a) => (
                <Fila
                  key={a.id}
                  titulo={a.recursoNombre}
                  detalle={`${a.descripcion} · Reportada el ${formatoFechaHora(a.reportadaEn)}`}
                  acciones={
                    <Boton
                      disabled={ocupado}
                      aria-label={`Abrir orden de reparación de ${a.recursoNombre}, avería n.º ${a.id}`}
                      onClick={() => void abrirOrdenDe(a)}
                    >
                      Abrir orden
                    </Boton>
                  }
                />
              ))}
            </Lista>
          )}

          <h3 id="titulo-ordenes-lista">Órdenes</h3>
          {datos.ordenes.length === 0 ? (
            <Vacio>Todavía no hay órdenes de reparación.</Vacio>
          ) : (
            <Lista etiqueta="titulo-ordenes-lista">
              {datos.ordenes.map((o) => {
                const siguiente = SIGUIENTE_ORDEN[o.estado]
                const abierto = historialAbierto === o.id
                return (
                  <Fila
                    key={o.id}
                    titulo={o.recursoNombre}
                    detalle={`Orden n.º ${o.id} · ${o.descripcion}`}
                    estado={<Estado valor={o.estado} etiqueta={ETIQUETA_ORDEN[o.estado]} />}
                    acciones={
                      <>
                        {siguiente && (
                          <Boton
                            disabled={ocupado}
                            aria-label={`${siguiente.boton}: orden n.º ${o.id} de ${o.recursoNombre}`}
                            onClick={() => void avanzar(o, siguiente.estado)}
                          >
                            {siguiente.boton}
                          </Boton>
                        )}
                        <Boton
                          variante="secundario"
                          aria-expanded={abierto}
                          aria-label={`${abierto ? 'Ocultar' : 'Ver'} historial de la orden n.º ${o.id}`}
                          onClick={() => setHistorialAbierto(abierto ? null : o.id)}
                        >
                          {abierto ? 'Ocultar historial' : 'Historial'}
                        </Boton>
                      </>
                    }
                  >
                    {abierto && <HistorialOrden ordenId={o.id} />}
                  </Fila>
                )
              })}
            </Lista>
          )}
        </>
      )}

      <ErroresLista titulo="No se pudo completar la acción:" errores={errores} />
      <MensajeOk mensaje={mensaje} />
    </Seccion>
  )
}
