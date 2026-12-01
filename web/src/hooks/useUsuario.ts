import { useEffect, useState } from 'react'
import { obtenerUsuario, type Usuario } from '../api.ts'

// Quién es la persona con sesión iniciada y qué rol tiene (GET /auth/yo).
export function useUsuario(): Usuario | null {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  useEffect(() => {
    let activo = true
    obtenerUsuario()
      .then((u) => {
        if (activo) setUsuario(u)
      })
      .catch(() => {
        if (activo) setUsuario(null)
      })
    return () => {
      activo = false
    }
  }, [])
  return usuario
}
