import { useState } from 'react'
import { cambiarMantenimiento, listarRecursosParaMantenimiento, type Recurso } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import Carga from '../../components/Carga.tsx'
import { Estado, Fila, Lista, Vacio } from '../../components/Lista.tsx'
import { ErroresLista, MensajeOk } from '../../components/Mensajes.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useDatos } from '../../hooks/useDatos.ts'
import { useRefresco } from '../../hooks/refresco.tsx'

const ETIQUETA_ESTADO: Record<Recurso['estado'], string> = {
  disponible: 'Disponible',
  averiado: 'Averiado',
  retirado: 'Retirado por mantenimiento',
}

// HU-11 (solo coordinador): retirar un recurso por mantenimiento y volver a incorporarlo.
export default function Mantenimiento() {
  const { refrescar } = useRefresco()
  const { datos: recursos, cargando, actualizando, error, recargar } = useDatos<Recurso[]>(
    'mantenimiento',
    listarRecursosParaMantenimiento,
    [],
  )
  const [enCurso, setEnCurso] = useState<number | null>(null)
  const { ocupado, errores, mensaje, ejecutar } = useAccion()

  async function gestionar(recurso: Recurso) {
    const reincorporar = recurso.estado === 'retirado'
    setEnCurso(recurso.id)
    await ejecutar(async () => {
      await cambiarMantenimiento(recurso.id, reincorporar ? 'reincorporar' : 'retirar')
      refrescar('mantenimiento', 'catalogo', 'pendientes', 'confirmadas')
      return reincorporar ? `«${recurso.nombre}» reincorporado.` : `«${recurso.nombre}» retirado por mantenimiento.`
    }, 'No se pudo actualizar el mantenimiento.')
    setEnCurso(null)
  }

  return (
    <Seccion id="titulo-mantenimiento" titulo="Mantenimiento de recursos">
      <div className="barra-seccion">
        <Boton variante="secundario" disabled={cargando || actualizando || ocupado} onClick={() => void recargar()}>
          Actualizar recursos
        </Boton>
      </div>
      <ErroresLista titulo="No se pudo actualizar el mantenimiento:" errores={errores} />
      <MensajeOk mensaje={mensaje} />
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando recursos…"
        textoError="No se pudieron cargar los recursos para mantenimiento."
        onReintentar={() => void recargar()}
      />
      {!cargando && !error && recursos.length === 0 && <Vacio>No hay recursos publicados.</Vacio>}
      {!cargando && !error && recursos.length > 0 && (
        <Lista>
          {recursos.map((r) => (
            <Fila
              key={r.id}
              titulo={`${r.nombre} (n.º ${r.id})`}
              detalle={r.estado === 'averiado' ? 'Resuelve su orden de reparación para poder retirarlo.' : undefined}
              estado={<Estado valor={r.estado} etiqueta={ETIQUETA_ESTADO[r.estado]} />}
              acciones={
                <Boton disabled={ocupado || r.estado === 'averiado'} onClick={() => void gestionar(r)}>
                  {ocupado && enCurso === r.id ? 'Guardando…' : r.estado === 'retirado' ? 'Reincorporar' : 'Retirar por mantenimiento'}
                </Boton>
              }
            />
          ))}
        </Lista>
      )}
    </Seccion>
  )
}
