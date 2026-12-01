import { CATEGORIAS } from '../api.ts'

// Las funciones de api.ts lanzan un arreglo de mensajes en español; cualquier otro fallo usa el mensaje de respaldo.
export const mensajesDe = (err: unknown, respaldo: string): string[] =>
  Array.isArray(err) && err.length > 0 && err.every((m) => typeof m === 'string') ? err : [respaldo]

// '2026-11-21' → '21/11/2026'
export const formatoFecha = (iso: string) => iso.split('-').reverse().join('/')

export const formatoRango = (rango: { inicio: string; fin: string }) =>
  `${formatoFecha(rango.inicio)} – ${formatoFecha(rango.fin)}`

export const etiquetaCategoria = (valor: string) => CATEGORIAS.find((c) => c.valor === valor)?.etiqueta ?? valor

// Fecha y hora local de un instante (el historial de las órdenes guarda cuándo cambió cada estado).
export const formatoFechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' })
