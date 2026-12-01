import { obtenerImpacto, type PanelImpacto as Impacto } from '../../api.ts'
import Carga from '../../components/Carga.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useDatos } from '../../hooks/useDatos.ts'

// HU-10 (solo coordinador): cifras del impacto de la plataforma.
export default function PanelImpacto() {
  const { datos, cargando, error, recargar } = useDatos<Impacto | null>('impacto', obtenerImpacto, null)

  return (
    <Seccion id="titulo-impacto" titulo="Panel de impacto">
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando impacto…"
        textoError="No se pudo cargar el panel de impacto."
        onReintentar={() => void recargar()}
      />
      {!cargando && !error && datos && (
        <div className="panel-impacto">
          <div>
            <strong>{datos.prestamosCompletados}</strong>
            <span>Préstamos completados</span>
          </div>
          <div>
            <strong>{datos.reparacionesResueltas}</strong>
            <span>Reparaciones resueltas</span>
          </div>
          <div>
            <strong>{datos.recursosReutilizados}</strong>
            <span>Recursos reutilizados</span>
          </div>
        </div>
      )}
    </Seccion>
  )
}
