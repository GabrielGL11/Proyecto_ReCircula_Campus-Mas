import type { ReactNode } from 'react'

// Lista de filas del catálogo, de solicitudes, de órdenes, etc. Todas comparten el mismo diseño:
//   [ título + detalle ]  [ estado ]  [ botones ]
// y en el móvil los botones pasan a una línea propia y se reparten el ancho.
export function Lista({ children, etiqueta }: { children: ReactNode; etiqueta?: string }) {
  return (
    <ul className="lista" aria-labelledby={etiqueta}>
      {children}
    </ul>
  )
}

interface FilaProps {
  titulo: ReactNode
  detalle?: ReactNode
  estado?: ReactNode
  acciones?: ReactNode
  // Contenido que se despliega debajo de la fila (formularios, historial...).
  children?: ReactNode
}

export function Fila({ titulo, detalle, estado, acciones, children }: FilaProps) {
  return (
    <li className="lista-item">
      <div className="fila">
        <div className="fila-texto">
          <span className="fila-titulo">{titulo}</span>
          {detalle && <small className="fila-detalle">{detalle}</small>}
        </div>
        {estado}
        {acciones && <div className="fila-acciones">{acciones}</div>}
      </div>
      {children}
    </li>
  )
}

// Etiqueta de estado: redondeada y sin relieve, para que no se confunda con un botón.
export function Estado({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  return <span className={`estado ${valor}`}>{etiqueta}</span>
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="vacio">{children}</p>
}
