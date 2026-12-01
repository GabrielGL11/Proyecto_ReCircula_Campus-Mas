import type { ComponentPropsWithRef } from 'react'

// ÚNICO botón de la aplicación: mismo alto, tipografía, bordes y espacio en todas las pantallas.
//  - primario:   la acción principal de una fila o formulario (relleno azul marino).
//  - secundario: acciones alternativas o de apoyo (borde azul marino, fondo blanco).
interface Props extends ComponentPropsWithRef<'button'> {
  variante?: 'primario' | 'secundario'
}

export default function Boton({ variante = 'primario', type = 'button', className, ...resto }: Props) {
  const clases = ['boton', `boton-${variante}`, className].filter(Boolean).join(' ')
  return <button type={type} className={clases} {...resto} />
}
