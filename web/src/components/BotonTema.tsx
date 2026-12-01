import { useTema } from '../hooks/useTema.ts'
import Boton from './Boton.tsx'

// Cambia entre modo claro y oscuro. Está en el login y en el encabezado.
export default function BotonTema() {
  const { tema, alternar } = useTema()
  return (
    <Boton variante="secundario" onClick={alternar}>
      {tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}
    </Boton>
  )
}
