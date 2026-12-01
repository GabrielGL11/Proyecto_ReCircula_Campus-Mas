import { useState, type FormEvent } from 'react'
import { anotarEnListaEspera, crearSolicitud, type Recurso } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import { MensajeError, MensajeOk } from '../../components/Mensajes.tsx'
import Carga from '../../components/Carga.tsx'
import { Estado, Fila, Lista, Vacio } from '../../components/Lista.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useRefresco } from '../../hooks/refresco.tsx'
import { etiquetaCategoria, formatoFecha } from '../../utils/formato.ts'
import FiltrosCatalogo, { type BorradorFiltros } from './FiltrosCatalogo.tsx'
import FormularioAveria from './FormularioAveria.tsx'
import FormularioFechas from './FormularioFechas.tsx'
import { useCatalogo } from './useCatalogo.ts'

// Qué formulario está desplegado y en qué recurso. Solo puede haber uno a la vez.
type Abierto = { tipo: 'solicitud' | 'espera' | 'averia'; recursoId: number } | null

// HU-02 (buscar), HU-03 (solicitar), HU-06 (reportar avería) y HU-07 (lista de espera).
export default function Catalogo({ puedeSolicitar }: { puedeSolicitar: boolean }) {
  const { refrescar } = useRefresco()
  const { recursos, cargando, actualizando, error, aplicarFiltros, recargar } = useCatalogo()
  const [borrador, setBorrador] = useState<BorradorFiltros>({ categoria: '', desde: '', hasta: '' })
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null)
  const [filtrosActivos, setFiltrosActivos] = useState(false)
  const [abierto, setAbierto] = useState<Abierto>(null)
  const [confirmacion, setConfirmacion] = useState<string | null>(null)

  function buscar(e: FormEvent) {
    e.preventDefault()
    const { categoria, desde, hasta } = borrador
    setErrorFiltro(null)
    if ((desde && !hasta) || (!desde && hasta)) {
      setErrorFiltro('Indica la fecha inicial y la final.')
      return
    }
    if (desde && hasta && hasta < desde) {
      setErrorFiltro('La fecha final no puede ser anterior a la inicial.')
      return
    }
    setFiltrosActivos(Boolean(categoria || desde))
    aplicarFiltros({ categoria, desde, hasta })
  }

  function limpiar() {
    setBorrador({ categoria: '', desde: '', hasta: '' })
    setErrorFiltro(null)
    setFiltrosActivos(false)
    aplicarFiltros({})
  }

  function alternar(tipo: NonNullable<Abierto>['tipo'], recurso: Recurso) {
    setConfirmacion(null)
    setAbierto((actual) => (actual?.tipo === tipo && actual.recursoId === recurso.id ? null : { tipo, recursoId: recurso.id }))
  }

  function terminar(mensaje: string) {
    setAbierto(null)
    setConfirmacion(mensaje)
  }

  const hayLista = !cargando && !error && !errorFiltro

  return (
    <Seccion id="titulo-catalogo" titulo="Catálogo">
      <FiltrosCatalogo valor={borrador} alCambiar={setBorrador} alBuscar={buscar} alLimpiar={limpiar} />

      {errorFiltro && <MensajeError>{errorFiltro}</MensajeError>}

      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando catálogo…"
        textoError="No se pudo cargar el catálogo. Revisa que la API esté encendida."
        onReintentar={() => void recargar()}
      />
      {actualizando && !cargando && <p role="status" className="actualizando">Actualizando…</p>}

      {hayLista && recursos.length === 0 && (
        <Vacio>
          {filtrosActivos
            ? 'Sin resultados: no hay recursos disponibles con esos filtros. Prueba otras fechas o categoría.'
            : 'Aún no hay recursos publicados. Publica el primero con el formulario.'}
        </Vacio>
      )}

      {hayLista && recursos.length > 0 && (
        <Lista>
          {recursos.map((r) => {
            const libre = r.estado === 'disponible'
            const desplegado = abierto?.recursoId === r.id ? abierto.tipo : null
            return (
              <Fila
                key={r.id}
                titulo={r.nombre}
                detalle={etiquetaCategoria(r.categoria)}
                estado={<Estado valor={r.estado} etiqueta={libre ? 'Disponible' : 'Averiado'} />}
                acciones={
                  <>
                    {puedeSolicitar && (
                      <>
                        <Boton
                          disabled={!libre}
                          aria-expanded={desplegado === 'solicitud'}
                          aria-label={`Solicitar ${r.nombre}`}
                          onClick={() => alternar('solicitud', r)}
                        >
                          Solicitar
                        </Boton>
                        <Boton
                          variante="secundario"
                          disabled={!libre}
                          aria-expanded={desplegado === 'espera'}
                          aria-label={`Lista de espera de ${r.nombre}`}
                          onClick={() => alternar('espera', r)}
                        >
                          Lista de espera
                        </Boton>
                      </>
                    )}
                    <Boton
                      variante="secundario"
                      disabled={!libre}
                      aria-expanded={desplegado === 'averia'}
                      aria-label={`Reportar avería de ${r.nombre}`}
                      onClick={() => alternar('averia', r)}
                    >
                      Reportar avería
                    </Boton>
                  </>
                }
              >
                {desplegado === 'averia' && (
                  <FormularioAveria recursoId={r.id} alExito={terminar} alCancelar={() => setAbierto(null)} />
                )}

                {desplegado === 'solicitud' && (
                  <FormularioFechas
                    idBase={`solicitud-${r.id}`}
                    tipo="solicitud"
                    inicioInicial={borrador.desde}
                    finInicial={borrador.hasta}
                    textoEnviar="Enviar solicitud"
                    textoEnviando="Enviando…"
                    tituloErrores="No se pudo enviar la solicitud:"
                    respaldo="No se pudo enviar la solicitud."
                    enviar={async (inicio, fin) => {
                      const nueva = await crearSolicitud({ recursoId: r.id, inicio, fin })
                      refrescar('solicitudes')
                      return `Solicitud enviada: «${nueva.recursoNombre}» del ${formatoFecha(nueva.rango.inicio)} al ${formatoFecha(nueva.rango.fin)}. Queda pendiente de aprobación.`
                    }}
                    alExito={terminar}
                    alCancelar={() => setAbierto(null)}
                  />
                )}

                {desplegado === 'espera' && (
                  <FormularioFechas
                    idBase={`espera-${r.id}`}
                    tipo="espera"
                    inicioInicial={borrador.desde}
                    finInicial={borrador.hasta}
                    textoEnviar="Anotarme en espera"
                    textoEnviando="Anotando…"
                    tituloErrores="No se pudo anotar en la lista de espera:"
                    respaldo="No se pudo anotar en la lista de espera."
                    enviar={async (inicio, fin) => {
                      const nueva = await anotarEnListaEspera({ recursoId: r.id, inicio, fin })
                      refrescar('espera')
                      return `Te has anotado en la lista de espera de «${nueva.recursoNombre}» del ${formatoFecha(nueva.rango.inicio)} al ${formatoFecha(nueva.rango.fin)}. Cuando se libere, pasarás a solicitud pendiente.`
                    }}
                    alExito={terminar}
                    alCancelar={() => setAbierto(null)}
                  />
                )}
              </Fila>
            )
          })}
        </Lista>
      )}

      <MensajeOk mensaje={confirmacion} />
    </Seccion>
  )
}
