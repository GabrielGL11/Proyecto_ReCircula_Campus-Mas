import type { ReactNode } from 'react'

// Mensajes de la interfaz: todos se ven y se anuncian igual (RNF-01: los lectores de pantalla los leen).

// Lista de errores que devolvió la API, con un título ("No se pudo publicar:").
export function ErroresLista({ titulo, errores }: { titulo: string; errores: string[] }) {
  if (errores.length === 0) return null
  return (
    <div role="alert" className="mensaje error">
      <strong>{titulo}</strong>
      <ul>
        {errores.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  )
}

export function MensajeError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="mensaje error">
      {children}
    </div>
  )
}

// La región existe siempre para que el lector de pantalla anuncie el texto cuando aparece.
export function MensajeOk({ mensaje }: { mensaje: string | null }) {
  return (
    <div role="status" aria-live="polite">
      {mensaje && <p className="mensaje ok">{mensaje}</p>}
    </div>
  )
}
