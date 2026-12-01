// Modo claro u oscuro. Se guarda la elección de la persona; si nunca eligió, se usa la del sistema.
export type Tema = 'claro' | 'oscuro'

const CLAVE = 'recircula-tema'
const oyentes = new Set<() => void>()
let actual: Tema = 'claro'

function inicial(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado === 'claro' || guardado === 'oscuro') return guardado
  } catch {
    // Sin almacenamiento (ventana privada, bloqueado): se sigue con la preferencia del sistema.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

// Se llama una vez al arrancar, antes de pintar la página.
export function aplicarTemaInicial(): void {
  actual = inicial()
  document.documentElement.dataset.tema = actual
}

export const obtenerTema = (): Tema => actual

export function alternarTema(): void {
  actual = actual === 'oscuro' ? 'claro' : 'oscuro'
  document.documentElement.dataset.tema = actual
  try {
    localStorage.setItem(CLAVE, actual)
  } catch {
    // Si no se puede guardar, el cambio vale solo para esta visita.
  }
  oyentes.forEach((aviso) => aviso())
}

export function suscribirTema(aviso: () => void): () => void {
  oyentes.add(aviso)
  return () => {
    oyentes.delete(aviso)
  }
}
