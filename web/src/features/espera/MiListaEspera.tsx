import { useState } from 'react'
import { cancelarListaEspera, listarListaEspera, type EntradaEspera } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import Carga from '../../components/Carga.tsx'
import { Estado, Fila, Lista, Vacio } from '../../components/Lista.tsx'
import { MensajeError } from '../../components/Mensajes.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useDatos } from '../../hooks/useDatos.ts'
import { useRefresco } from '../../hooks/refresco.tsx'
import { formatoRango } from '../../utils/formato.ts'

const ETIQUETA_ESTADO: Record<EntradaEspera['estado'], string> = {
  en_espera: 'En espera',
  promovida: 'Promovida a pendiente',
  cancelada: 'Cancelada',
}

// HU-07 (solicitante): los lugares que la persona tiene en listas de espera, con opción de cancelarlos.
export default function MiListaEspera() {
  const { refrescar } = useRefresco()
  const { datos: entradas, cargando, error, recargar } = useDatos<EntradaEspera[]>('espera', listarListaEspera, [])
  const [enCurso, setEnCurso] = useState<number | null>(null)
  const { ocupado, errores, ejecutar } = useAccion()

  async function cancelar(id: number) {
    setEnCurso(id)
    const ok = await ejecutar(async () => {
      await cancelarListaEspera(id)
    }, 'No se pudo cancelar tu lugar en la lista de espera. Inténtalo de nuevo.')
    // Se recarga también si falló: quizá el lugar ya había cambiado de estado.
    if (!ok) void recargar()
    else refrescar('espera')
    setEnCurso(null)
  }

  return (
    <Seccion id="titulo-espera" titulo="Mi lista de espera">
      {errores.length > 0 && <MensajeError>{errores.join(' ')}</MensajeError>}
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando tu lista de espera…"
        textoError="No se pudo cargar tu lista de espera."
        onReintentar={() => void recargar()}
      />
      {!cargando && !error && entradas.length === 0 && <Vacio>No estás en la lista de espera de ningún recurso.</Vacio>}
      {!cargando && !error && entradas.length > 0 && (
        <Lista>
          {entradas.map((e) => (
            <Fila
              key={e.id}
              titulo={e.recursoNombre}
              detalle={formatoRango(e.rango)}
              estado={<Estado valor={e.estado} etiqueta={ETIQUETA_ESTADO[e.estado]} />}
              acciones={
                e.estado === 'en_espera' && (
                  <Boton
                    variante="secundario"
                    disabled={ocupado}
                    aria-label={`Cancelar espera de ${e.recursoNombre}`}
                    onClick={() => void cancelar(e.id)}
                  >
                    {ocupado && enCurso === e.id ? 'Cancelando…' : 'Cancelar espera'}
                  </Boton>
                )
              }
            />
          ))}
        </Lista>
      )}
    </Seccion>
  )
}
