import { useCallback, useEffect, useRef, useState } from 'react'
import { useRefresco, type Tema } from './refresco.tsx'

// Carga un bloque de datos y lo vuelve a cargar cuando alguien avisa con refrescar(tema).
// - cargando: solo la primera vez (después se sigue mostrando lo que ya había);
// - actualizando: hay una recarga en curso;
// - clave: si cambia (por ejemplo, los filtros), también se recarga.
// Si llegan dos respuestas, solo cuenta la de la última petición.
export function useDatos<T>(tema: Tema, obtener: () => Promise<T>, inicial: T, clave = '') {
  const { versiones } = useRefresco()
  const version = versiones[tema]
  const [datos, setDatos] = useState<T>(inicial)
  const [cargando, setCargando] = useState(true)
  const [actualizando, setActualizando] = useState(false)
  const [error, setError] = useState(false)
  const ultimaPeticion = useRef(0)
  const obtenerActual = useRef(obtener)

  useEffect(() => {
    obtenerActual.current = obtener
  })

  const recargar = useCallback(async () => {
    const mia = ++ultimaPeticion.current
    setActualizando(true)
    try {
      const resultado = await obtenerActual.current()
      if (mia !== ultimaPeticion.current) return
      setDatos(resultado)
      setError(false)
    } catch {
      if (mia === ultimaPeticion.current) setError(true)
    } finally {
      if (mia === ultimaPeticion.current) {
        setCargando(false)
        setActualizando(false)
      }
    }
  }, [])

  useEffect(() => {
    void recargar()
  }, [recargar, version, clave])

  return { datos, cargando, actualizando, error, recargar }
}
