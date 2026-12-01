import { useState } from 'react'
import { listarConfirmadas, registrarDevolucion, type Solicitud } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import Carga from '../../components/Carga.tsx'
import { Fila, Lista, Vacio } from '../../components/Lista.tsx'
import { ErroresLista, MensajeOk } from '../../components/Mensajes.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useDatos } from '../../hooks/useDatos.ts'
import { useRefresco } from '../../hooks/refresco.tsx'
import { formatoFecha, formatoRango } from '../../utils/formato.ts'

// HU-05 (solo coordinador): registrar que un préstamo confirmado se devolvió.
export default function PrestamosConfirmados() {
  const { refrescar } = useRefresco()
  const { datos: confirmadas, cargando, error, recargar } = useDatos<Solicitud[]>('confirmadas', listarConfirmadas, [])
  const [enCurso, setEnCurso] = useState<number | null>(null)
  const { ocupado, errores, mensaje, ejecutar } = useAccion()

  async function devolver(s: Solicitud) {
    setEnCurso(s.id)
    await ejecutar(async () => {
      const devuelta = await registrarDevolucion(s.id)
      refrescar('confirmadas', 'pendientes', 'catalogo', 'impacto')
      const fecha = devuelta.fechaDevolucionReal
      return fecha
        ? `Devolución de «${s.recursoNombre}» registrada el ${formatoFecha(fecha)}.`
        : `Devolución de «${s.recursoNombre}» registrada.`
    }, 'No se pudo registrar la devolución.')
    setEnCurso(null)
  }

  return (
    <Seccion id="titulo-devoluciones" titulo="Préstamos confirmados">
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando préstamos…"
        textoError="No se pudieron cargar los préstamos confirmados."
        onReintentar={() => void recargar()}
      />
      {!cargando && !error && confirmadas.length === 0 && <Vacio>No hay préstamos pendientes de devolución.</Vacio>}
      {!cargando && !error && confirmadas.length > 0 && (
        <Lista>
          {confirmadas.map((s) => (
            <Fila
              key={s.id}
              titulo={s.recursoNombre}
              detalle={`${formatoRango(s.rango)} · Solicitante n.º ${s.solicitanteId}`}
              acciones={
                <Boton
                  disabled={ocupado}
                  aria-label={`Registrar devolución de ${s.recursoNombre}, préstamo n.º ${s.id}`}
                  onClick={() => void devolver(s)}
                >
                  {ocupado && enCurso === s.id ? 'Registrando…' : 'Registrar devolución'}
                </Boton>
              }
            />
          ))}
        </Lista>
      )}
      <ErroresLista titulo="No se pudo registrar la devolución:" errores={errores} />
      <MensajeOk mensaje={mensaje} />
    </Seccion>
  )
}
