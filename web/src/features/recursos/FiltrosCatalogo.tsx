import type { FormEvent } from 'react'
import { CATEGORIAS } from '../../api.ts'
import Boton from '../../components/Boton.tsx'

export interface BorradorFiltros {
  categoria: string
  desde: string
  hasta: string
}

interface Props {
  valor: BorradorFiltros
  alCambiar: (nuevo: BorradorFiltros) => void
  alBuscar: (e: FormEvent) => void
  alLimpiar: () => void
}

// HU-02: filtros por categoría y por fechas.
export default function FiltrosCatalogo({ valor, alCambiar, alBuscar, alLimpiar }: Props) {
  return (
    <form onSubmit={alBuscar} noValidate className="filtros">
      <div className="campo">
        <label htmlFor="filtro-categoria">Categoría</label>
        <select
          id="filtro-categoria"
          value={valor.categoria}
          onChange={(e) => alCambiar({ ...valor, categoria: e.target.value })}
        >
          <option value="">Todas</option>
          {CATEGORIAS.map((c) => (
            <option key={c.valor} value={c.valor}>
              {c.etiqueta}
            </option>
          ))}
        </select>
      </div>
      <div className="campo">
        <label htmlFor="desde">Desde</label>
        <input id="desde" type="date" value={valor.desde} onChange={(e) => alCambiar({ ...valor, desde: e.target.value })} />
      </div>
      <div className="campo">
        <label htmlFor="hasta">Hasta</label>
        <input id="hasta" type="date" value={valor.hasta} onChange={(e) => alCambiar({ ...valor, hasta: e.target.value })} />
      </div>
      <div className="acciones">
        <Boton type="submit">Buscar</Boton>
        <Boton variante="secundario" onClick={alLimpiar}>
          Limpiar
        </Boton>
      </div>
    </form>
  )
}
