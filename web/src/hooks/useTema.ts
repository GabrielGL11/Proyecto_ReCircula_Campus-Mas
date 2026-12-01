import { useSyncExternalStore } from 'react'
import { alternarTema, obtenerTema, suscribirTema } from '../utils/tema.ts'

export function useTema() {
  const tema = useSyncExternalStore(suscribirTema, obtenerTema)
  return { tema, alternar: alternarTema }
}
