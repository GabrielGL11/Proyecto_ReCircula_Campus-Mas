import Boton from './Boton.tsx'

interface Props {
  cargando: boolean
  error: boolean
  textoCargando: string
  textoError: string
  onReintentar: () => void
}

// Estados de carga y de error de un bloque de datos, con el mismo aspecto en todas las secciones.
// Devuelve null cuando ya hay datos que mostrar.
export default function Carga({ cargando, error, textoCargando, textoError, onReintentar }: Props) {
  if (error) {
    return (
      <div role="alert" className="mensaje error">
        <p>{textoError}</p>
        <Boton onClick={onReintentar}>Reintentar</Boton>
      </div>
    )
  }
  if (cargando) return <p role="status">{textoCargando}</p>
  return null
}
