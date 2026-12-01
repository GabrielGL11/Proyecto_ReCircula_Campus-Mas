import { useState } from 'react'
import { aprobarSolicitud, listarPendientes, rechazarSolicitud, type Solicitud } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import Carga from '../../components/Carga.tsx'
import { Fila, Lista, Vacio } from '../../components/Lista.tsx'
import { ErroresLista, MensajeOk } from '../../components/Mensajes.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useDatos } from '../../hooks/useDatos.ts'
import { useRefresco } from '../../hooks/refresco.tsx'
import { formatoFecha, formatoRango } from '../../utils/formato.ts'

// HU-04: el propietario (o la coordinación) aprueba o rechaza las solicitudes pendientes.
export default function SolicitudesPorDecidir() {
  const { refrescar } = useRefresco()
  const { datos: pendientes, cargando, error, recargar } = useDatos<Solicitud[]>('pendientes', listarPendientes, [])
  const [enCurso, setEnCurso] = useState<number | null>(null)
  const { ocupado, errores, mensaje, ejecutar } = useAccion()

  async function decidir(s: Solicitud, accion: 'aprobar' | 'rechazar') {
    setEnCurso(s.id)
    // Si falla (por ejemplo, se superpone con un préstamo confirmado), la solicitud sigue pendiente (HU-04 b).
    await ejecutar(async () => {
      if (accion === 'aprobar') {
        await aprobarSolicitud(s.id)
        refrescar('pendientes', 'catalogo', 'confirmadas')
        return `Aprobada: «${s.recursoNombre}» queda confirmado del ${formatoFecha(s.rango.inicio)} al ${formatoFecha(s.rango.fin)} y el recurso se bloquea en esas fechas.`
      }
      await rechazarSolicitud(s.id)
      refrescar('pendientes', 'catalogo')
      return `Rechazada la solicitud de «${s.recursoNombre}».`
    }, 'No se pudo registrar la decisión.')
    setEnCurso(null)
  }

  return (
    <Seccion id="titulo-decidir" titulo="Solicitudes por decidir">
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando solicitudes…"
        textoError="No se pudieron cargar las solicitudes pendientes."
        onReintentar={() => void recargar()}
      />
      {!cargando && !error && pendientes.length === 0 && <Vacio>No hay solicitudes pendientes por decidir.</Vacio>}
      {!cargando && !error && pendientes.length > 0 && (
        <Lista>
          {pendientes.map((s) => {
            const detalle = `${s.recursoNombre} del ${formatoFecha(s.rango.inicio)} al ${formatoFecha(s.rango.fin)}`
            return (
              <Fila
                key={s.id}
                titulo={s.recursoNombre}
                detalle={`${formatoRango(s.rango)} · Solicitante n.º ${s.solicitanteId}`}
                acciones={
                  <>
                    <Boton
                      disabled={ocupado}
                      aria-label={`Aprobar solicitud de ${detalle}`}
                      onClick={() => void decidir(s, 'aprobar')}
                    >
                      {ocupado && enCurso === s.id ? 'Guardando…' : 'Aprobar'}
                    </Boton>
                    <Boton
                      variante="secundario"
                      disabled={ocupado}
                      aria-label={`Rechazar solicitud de ${detalle}`}
                      onClick={() => void decidir(s, 'rechazar')}
                    >
                      Rechazar
                    </Boton>
                  </>
                }
              />
            )
          })}
        </Lista>
      )}
      <ErroresLista titulo="No se pudo registrar la decisión:" errores={errores} />
      <MensajeOk mensaje={mensaje} />
    </Seccion>
  )
}
