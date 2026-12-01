import { useCallback, useState } from 'react'
import { mensajesDe } from '../utils/formato.ts'

// Estado común de cualquier acción del usuario (enviar un formulario, aprobar, devolver...):
// si está ocupada, qué errores devolvió la API y qué mensaje de éxito mostrar.
// La función que se le pasa puede devolver un texto: es el mensaje de éxito.
export function useAccion() {
  const [ocupado, setOcupado] = useState(false)
  const [errores, setErrores] = useState<string[]>([])
  const [mensaje, setMensaje] = useState<string | null>(null)

  const ejecutar = useCallback(async (accion: () => Promise<string | void>, respaldo: string): Promise<boolean> => {
    setOcupado(true)
    setErrores([])
    setMensaje(null)
    try {
      const texto = await accion()
      if (typeof texto === 'string') setMensaje(texto)
      return true
    } catch (err) {
      setErrores(mensajesDe(err, respaldo))
      return false
    } finally {
      setOcupado(false)
    }
  }, [])

  const limpiar = useCallback(() => {
    setErrores([])
    setMensaje(null)
  }, [])

  return { ocupado, errores, mensaje, ejecutar, limpiar }
}
