import { useState, type FormEvent } from 'react'
import Boton from '../../components/Boton.tsx'
import { ErroresLista } from '../../components/Mensajes.tsx'
import { useAccion } from '../../hooks/useAccion.ts'

interface Props {
  idBase: string
  tipo: 'solicitud' | 'espera'
  inicioInicial: string
  finInicial: string
  textoEnviar: string
  textoEnviando: string
  tituloErrores: string
  respaldo: string
  // Hace la petición y devuelve el mensaje de éxito.
  enviar: (inicio: string, fin: string) => Promise<string>
  alExito: (mensaje: string) => void
  alCancelar: () => void
}

// Formulario de dos fechas que comparten la solicitud de préstamo (HU-03) y la lista de espera (HU-07).
// Los datos escritos se conservan si hay error, para poder corregirlos (RNF-02).
export default function FormularioFechas(props: Props) {
  const { idBase, tipo, inicioInicial, finInicial, enviar, alExito, alCancelar } = props
  const [inicio, setInicio] = useState(inicioInicial)
  const [fin, setFin] = useState(finInicial)
  const { ocupado, errores, ejecutar } = useAccion()

  async function alEnviar(e: FormEvent) {
    e.preventDefault()
    await ejecutar(async () => {
      alExito(await enviar(inicio, fin))
    }, props.respaldo)
  }

  return (
    <form onSubmit={alEnviar} noValidate className={`subformulario subformulario-${tipo}`}>
      <div className="campo">
        <label htmlFor={`inicio-${idBase}`}>Inicio</label>
        <input
          id={`inicio-${idBase}`}
          type="date"
          value={inicio}
          onChange={(e) => setInicio(e.target.value)}
          aria-invalid={errores.length > 0 && !inicio}
        />
      </div>
      <div className="campo">
        <label htmlFor={`fin-${idBase}`}>Fin</label>
        <input
          id={`fin-${idBase}`}
          type="date"
          value={fin}
          onChange={(e) => setFin(e.target.value)}
          aria-invalid={errores.length > 0 && !fin}
        />
      </div>
      <div className="acciones">
        <Boton type="submit" disabled={ocupado}>
          {ocupado ? props.textoEnviando : props.textoEnviar}
        </Boton>
        <Boton variante="secundario" onClick={alCancelar}>
          Cancelar
        </Boton>
      </div>
      <ErroresLista titulo={props.tituloErrores} errores={errores} />
    </form>
  )
}
