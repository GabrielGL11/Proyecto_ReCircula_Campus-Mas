import { useState, type FormEvent } from 'react'
import { reportarAveria } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import { ErroresLista } from '../../components/Mensajes.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useRefresco } from '../../hooks/refresco.tsx'

// HU-06: reportar que un recurso está dañado. Al enviarlo deja de aparecer disponible.
export default function FormularioAveria({
  recursoId,
  alExito,
  alCancelar,
}: {
  recursoId: number
  alExito: (mensaje: string) => void
  alCancelar: () => void
}) {
  const { refrescar } = useRefresco()
  const [descripcion, setDescripcion] = useState('')
  const { ocupado, errores, ejecutar } = useAccion()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    await ejecutar(async () => {
      await reportarAveria(recursoId, descripcion)
      refrescar('catalogo', 'ordenes', 'mantenimiento')
      alExito('La avería se reportó correctamente. El recurso ya no aparece disponible.')
    }, 'No se pudo reportar la avería.')
  }

  return (
    <form onSubmit={enviar} noValidate className="subformulario subformulario-averia">
      <div className="campo campo-ancho">
        <label htmlFor={`averia-${recursoId}`}>Describe el daño</label>
        <textarea
          id={`averia-${recursoId}`}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          aria-invalid={errores.length > 0 && !descripcion.trim()}
          placeholder="Explica qué está fallando"
          rows={3}
        />
      </div>
      <div className="acciones">
        <Boton type="submit" disabled={ocupado}>
          {ocupado ? 'Enviando…' : 'Enviar avería'}
        </Boton>
        <Boton variante="secundario" onClick={alCancelar}>
          Cancelar
        </Boton>
      </div>
      <ErroresLista titulo="No se pudo reportar la avería:" errores={errores} />
    </form>
  )
}
