import Boton from './components/Boton.tsx'
import BotonTema from './components/BotonTema.tsx'
import { RefrescoProvider } from './hooks/refresco.tsx'
import { useUsuario } from './hooks/useUsuario.ts'
import { useSesion } from './auth/sesion.ts'
import { permisosDe } from './utils/permisos.ts'
import PanelImpacto from './features/impacto/PanelImpacto.tsx'
import Catalogo from './features/recursos/Catalogo.tsx'
import PublicarRecurso from './features/recursos/PublicarRecurso.tsx'
import MiListaEspera from './features/espera/MiListaEspera.tsx'
import Mantenimiento from './features/mantenimiento/Mantenimiento.tsx'
import OrdenesReparacion from './features/ordenes/OrdenesReparacion.tsx'
import MisSolicitudes from './features/solicitudes/MisSolicitudes.tsx'
import PrestamosConfirmados from './features/solicitudes/PrestamosConfirmados.tsx'
import SolicitudesPorDecidir from './features/solicitudes/SolicitudesPorDecidir.tsx'

// Página principal. Solo arma la pantalla: cada sección vive en src/features/ y carga sus propios datos.
// Qué secciones se muestran depende del rol (ver utils/permisos.ts).
export default function App() {
  const { session, cerrarSesion } = useSesion()
  const usuario = useUsuario()
  const permisos = permisosDe(usuario)

  return (
    <RefrescoProvider>
      <main className="pagina">
        <header className="encabezado">
          <h1>ReCircula Campus</h1>
          <p>Publica y encuentra recursos tecnológicos del campus.</p>
          <p className="sesion">
            <span>
              Sesión de {session?.user.email}
              {usuario && ` (${usuario.rol})`}
            </span>
            <Boton variante="secundario" onClick={() => void cerrarSesion()}>
              Cerrar sesión
            </Boton>
            <BotonTema />
          </p>
        </header>

        {permisos.puedeGestionar && <PanelImpacto />}
        {permisos.puedePublicar && <PublicarRecurso />}
        <Catalogo puedeSolicitar={permisos.puedeSolicitar} />
        {permisos.puedeDecidir && <SolicitudesPorDecidir />}
        {permisos.puedeDevolver && <PrestamosConfirmados />}
        {permisos.puedeGestionar && <Mantenimiento />}
        {permisos.puedeGestionar && <OrdenesReparacion />}
        {permisos.puedeSolicitar && <MisSolicitudes />}
        {permisos.puedeSolicitar && <MiListaEspera />}
      </main>
    </RefrescoProvider>
  )
}
