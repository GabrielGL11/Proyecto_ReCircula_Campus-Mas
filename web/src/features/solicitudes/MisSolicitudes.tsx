import { listarSolicitudes, type Solicitud } from '../../api.ts'
import Carga from '../../components/Carga.tsx'
import { Estado, Fila, Lista, Vacio } from '../../components/Lista.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useDatos } from '../../hooks/useDatos.ts'
import { formatoFecha, formatoRango } from '../../utils/formato.ts'

const ETIQUETA_ESTADO: Record<Solicitud['estado'], string> = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  rechazada: 'Rechazada',
  devuelta: 'Devuelta',
  en_espera_mantenimiento: 'En espera por mantenimiento',
}

// HU-03 (solicitante): las solicitudes de préstamo de la persona con sesión iniciada.
export default function MisSolicitudes() {
  const { datos: solicitudes, cargando, error, recargar } = useDatos<Solicitud[]>('solicitudes', listarSolicitudes, [])

  return (
    <Seccion id="titulo-solicitudes" titulo="Mis solicitudes">
      <Carga
        cargando={cargando}
        error={error}
        textoCargando="Cargando tus solicitudes…"
        textoError="No se pudieron cargar tus solicitudes."
        onReintentar={() => void recargar()}
      />
      {!cargando && !error && solicitudes.length === 0 && (
        <Vacio>Aún no has solicitado ningún recurso. Usa «Solicitar» en el catálogo.</Vacio>
      )}
      {!cargando && !error && solicitudes.length > 0 && (
        <Lista>
          {solicitudes.map((s) => (
            <Fila
              key={s.id}
              titulo={s.recursoNombre}
              detalle={
                s.fechaDevolucionReal
                  ? `${formatoRango(s.rango)} · Devuelto el ${formatoFecha(s.fechaDevolucionReal)}`
                  : formatoRango(s.rango)
              }
              estado={<Estado valor={s.estado} etiqueta={ETIQUETA_ESTADO[s.estado]} />}
            />
          ))}
        </Lista>
      )}
    </Seccion>
  )
}
