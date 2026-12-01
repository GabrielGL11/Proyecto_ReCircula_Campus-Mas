import type { Usuario } from '../api.ts'

// Qué ve cada rol. La regla de verdad está en la API y en la base; esto solo evita mostrar lo que no le toca.
export function permisosDe(usuario: Usuario | null) {
  const rol = usuario?.rol
  const esCoordinador = rol === 'coordinador'
  const esPropietario = rol === 'propietario'
  return {
    puedePublicar: esPropietario || esCoordinador, // HU-01
    puedeSolicitar: rol === 'solicitante', // HU-03 y HU-07
    puedeDecidir: esPropietario || esCoordinador, // HU-04
    puedeDevolver: esCoordinador, // HU-05
    puedeGestionar: esCoordinador, // HU-08, HU-10 y HU-11
  }
}
