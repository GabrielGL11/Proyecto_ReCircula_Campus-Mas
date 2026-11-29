import { useEffect, useRef } from 'react';
import { useSesion } from './sesion';

// Aviso modal: la sesión está por cerrarse por inactividad. Hay que pulsar el botón para seguir.
export default function AvisoInactividad() {
  const { segundosParaCerrar, seguirConectado, cerrarSesion } = useSesion();
  const boton = useRef<HTMLButtonElement>(null);
  const visible = segundosParaCerrar !== null;

  useEffect(() => {
    if (visible) boton.current?.focus();
  }, [visible]);

  if (!visible) return null;
  return (
    <div className="aviso-fondo">
      <div role="alertdialog" aria-modal="true" aria-labelledby="aviso-titulo" className="aviso-inactividad">
        <h2 id="aviso-titulo">¿Sigues ahí?</h2>
        <p>
          Por seguridad, tu sesión se cerrará en <strong>{segundosParaCerrar} s</strong> por inactividad.
        </p>
        <div className="acciones">
          <button ref={boton} type="button" onClick={seguirConectado}>
            Seguir conectado
          </button>
          <button type="button" className="secundario" onClick={() => void cerrarSesion()}>
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
