import { useCallback, useState } from 'react'
import { listarRecursos, type Filtros, type Recurso } from '../../api.ts'
import { useDatos } from '../../hooks/useDatos.ts'

// HU-02: el catálogo y los filtros que se le aplican. Si los filtros no cambian, volver a buscar recarga igual.
export function useCatalogo() {
  const [filtros, setFiltros] = useState<Filtros>({})
  const { datos, cargando, actualizando, error, recargar } = useDatos<Recurso[]>(
    'catalogo',
    () => listarRecursos(filtros),
    [],
    JSON.stringify(filtros),
  )

  const aplicarFiltros = useCallback(
    (nuevos: Filtros) => {
      if (JSON.stringify(nuevos) === JSON.stringify(filtros)) void recargar()
      else setFiltros(nuevos)
    },
    [filtros, recargar],
  )

  return { recursos: datos, cargando, actualizando, error, aplicarFiltros, recargar }
}
