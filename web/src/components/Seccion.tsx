import type { ReactNode } from 'react'

// Sección de la página: título numerado (lo numera el CSS) y contenido.
export default function Seccion({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {children}
    </section>
  )
}
