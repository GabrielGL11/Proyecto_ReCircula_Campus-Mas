import { useCallback, useEffect, useRef, useState } from 'react';

// Cierra la sesión cuando la persona deja de usar la página (por si se va y deja la pantalla abierta).
// - Cuenta ratón, teclado, toques y scroll. Entre pestañas se comparte la última actividad (localStorage),
//   así que usar una pestaña mantiene viva a las demás.
// - Compara marcas de tiempo (no un solo setTimeout): si el equipo se suspende, al despertar se cierra de inmediato.
const CLAVE = 'recircula:ultima-actividad';
const EVENTOS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'] as const;

interface Opciones {
  limiteMs: number; // inactividad total permitida
  avisoMs: number; // cuánto antes de cerrar se avisa
  alExpirar: () => void;
}

function leerUltima(respaldo: number): number {
  try {
    const guardado = Number(localStorage.getItem(CLAVE));
    return Number.isFinite(guardado) && guardado > 0 ? guardado : respaldo;
  } catch {
    return respaldo; // localStorage bloqueado: se usa solo la actividad de esta pestaña
  }
}

export function useInactividad(activo: boolean, { limiteMs, avisoMs, alExpirar }: Opciones) {
  const [segundosRestantes, setSegundosRestantes] = useState<number | null>(null);
  const ultima = useRef(0); // se fija en el efecto al activarse
  const avisando = useRef(false);
  const ultimoRegistro = useRef(0);
  const expirar = useRef(alExpirar);

  useEffect(() => {
    expirar.current = alExpirar;
  }, [alExpirar]);

  // Anota "ahora" como última actividad (sin tocar el estado de React).
  const marcar = useCallback(() => {
    const ahora = Date.now();
    ultimoRegistro.current = ahora;
    ultima.current = ahora;
    try {
      localStorage.setItem(CLAVE, String(ahora));
    } catch {
      /* sin localStorage: se sigue con la memoria de esta pestaña */
    }
  }, []);

  const registrar = useCallback(
    (forzar = false) => {
      // Con el aviso en pantalla, mover el ratón no cuenta: hay que pulsar "Seguir conectado".
      if (avisando.current && !forzar) return;
      if (!forzar && Date.now() - ultimoRegistro.current < 1000) return; // no escribir en cada movimiento
      marcar();
      if (forzar) {
        avisando.current = false;
        setSegundosRestantes(null);
      }
    },
    [marcar],
  );

  useEffect(() => {
    if (!activo) {
      avisando.current = false;
      return; // el valor devuelto ya es null cuando no hay sesión (ver abajo)
    }
    marcar();

    const alActividad = () => registrar();
    EVENTOS.forEach((e) => window.addEventListener(e, alActividad, { passive: true }));
    // Actividad en otra pestaña.
    const alCambioAjeno = (e: StorageEvent) => {
      if (e.key === CLAVE && !avisando.current) ultima.current = leerUltima(ultima.current);
    };
    window.addEventListener('storage', alCambioAjeno);

    const reloj = window.setInterval(() => {
      ultima.current = Math.max(ultima.current, leerUltima(0));
      const restante = limiteMs - (Date.now() - ultima.current);
      if (restante <= 0) {
        window.clearInterval(reloj);
        avisando.current = false;
        setSegundosRestantes(null);
        expirar.current();
      } else if (restante <= avisoMs) {
        avisando.current = true;
        setSegundosRestantes(Math.ceil(restante / 1000));
      } else if (avisando.current) {
        // Otra pestaña registró actividad: se retira el aviso.
        avisando.current = false;
        setSegundosRestantes(null);
      }
    }, 1000);

    return () => {
      EVENTOS.forEach((e) => window.removeEventListener(e, alActividad));
      window.removeEventListener('storage', alCambioAjeno);
      window.clearInterval(reloj);
      avisando.current = false;
      setSegundosRestantes(null); // al desactivarse (cerrar sesión) no queda un aviso viejo para el próximo inicio
    };
  }, [activo, limiteMs, avisoMs, registrar, marcar]);

  return { segundosRestantes: activo ? segundosRestantes : null, seguirConectado: () => registrar(true) };
}