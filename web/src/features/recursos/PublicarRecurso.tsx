import { useState, type FormEvent } from 'react'
import { CATEGORIAS, publicarRecurso } from '../../api.ts'
import Boton from '../../components/Boton.tsx'
import { ErroresLista, MensajeOk } from '../../components/Mensajes.tsx'
import Seccion from '../../components/Seccion.tsx'
import { useAccion } from '../../hooks/useAccion.ts'
import { useRefresco } from '../../hooks/refresco.tsx'

// HU-01: publicar un recurso. El propietario sale del token de la sesión, no del formulario.
export default function PublicarRecurso() {
  const { refrescar } = useRefresco()
  const [nombre, setNombre] = useState('')
  const [categoria, setCategoria] = useState('')
  const { ocupado, errores, mensaje, ejecutar } = useAccion()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    await ejecutar(async () => {
      const nuevo = await publicarRecurso({ nombre, categoria })
      setNombre('')
      setCategoria('')
      refrescar('catalogo', 'mantenimiento')
      return `«${nuevo.nombre}» se publicó y ya aparece como disponible.`
    }, 'No se pudo publicar el recurso.')
  }

  return (
    <Seccion id="titulo-form" titulo="Publicar un recurso">
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="nombre">Nombre del recurso</label>
          <input
            id="nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            aria-invalid={errores.length > 0 && !nombre.trim()}
            placeholder="Ej.: Calculadora Casio fx-991"
          />
        </div>

        <div className="campo">
          <label htmlFor="categoria">Categoría</label>
          <select
            id="categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            aria-invalid={errores.length > 0 && !categoria}
          >
            <option value="">Selecciona una categoría</option>
            {CATEGORIAS.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.etiqueta}
              </option>
            ))}
          </select>
        </div>

        <ErroresLista titulo="No se pudo publicar:" errores={errores} />
        <MensajeOk mensaje={mensaje} />

        <Boton type="submit" disabled={ocupado}>
          {ocupado ? 'Publicando…' : 'Publicar recurso'}
        </Boton>
      </form>
    </Seccion>
  )
}
