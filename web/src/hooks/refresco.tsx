import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

// Cada bloque de datos de la pantalla es un "tema". Cuando una acción cambia algo (por ejemplo, aprobar una
// solicitud cambia el catálogo), avisa con refrescar('catalogo') y los bloques interesados se vuelven a cargar.
// Así las secciones no se conocen entre sí: solo comparten este aviso.
export type Tema =
  | 'catalogo'
  | 'pendientes'
  | 'confirmadas'
  | 'mantenimiento'
  | 'ordenes'
  | 'impacto'
  | 'solicitudes'
  | 'espera'

type Versiones = Record<Tema, number>

const INICIAL: Versiones = {
  catalogo: 0,
  pendientes: 0,
  confirmadas: 0,
  mantenimiento: 0,
  ordenes: 0,
  impacto: 0,
  solicitudes: 0,
  espera: 0,
}

interface Contexto {
  versiones: Versiones
  refrescar: (...temas: Tema[]) => void
}

const RefrescoContext = createContext<Contexto | null>(null)

export function RefrescoProvider({ children }: { children: ReactNode }) {
  const [versiones, setVersiones] = useState<Versiones>(INICIAL)
  const refrescar = useCallback((...temas: Tema[]) => {
    setVersiones((actual) => {
      const siguiente = { ...actual }
      for (const tema of temas) siguiente[tema] += 1
      return siguiente
    })
  }, [])
  const valor = useMemo(() => ({ versiones, refrescar }), [versiones, refrescar])
  return <RefrescoContext.Provider value={valor}>{children}</RefrescoContext.Provider>
}

export function useRefresco(): Contexto {
  const valor = useContext(RefrescoContext)
  if (!valor) throw new Error('useRefresco debe usarse dentro de <RefrescoProvider>')
  return valor
}
