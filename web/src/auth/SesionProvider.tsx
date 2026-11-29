import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { SesionContext } from './sesion';
import { useInactividad } from './useInactividad';

// Minutos sin usar la página antes de cerrar la sesión (configurable con VITE_INACTIVIDAD_MINUTOS).
const minutos = Number(import.meta.env.VITE_INACTIVIDAD_MINUTOS);
const LIMITE_MS = (Number.isFinite(minutos) && minutos >= 2 ? minutos : 15) * 60_000;
const AVISO_MS = 60_000; // se avisa 1 minuto antes

// Mantiene la sesión de Supabase y avisa a la web cuando cambia (login, logout, renovación del token).
export default function SesionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  const [cerradaPorInactividad, setCerradaPorInactividad] = useState(false);

  useEffect(() => {
    let activo = true; // evita actualizar el estado si el componente ya se desmontó
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (activo) setSession(data.session);
      })
      .catch(() => {
        if (activo) setSession(null); // si falla, se muestra el login en lugar de quedarse en "Cargando…"
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    const { data } = supabase.auth.onAuthStateChange((evento, nueva) => {
      setSession(nueva);
      if (evento === 'SIGNED_IN') setCerradaPorInactividad(false);
    });
    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const cerrarSesion = useCallback(async () => {
    // signOut() invalida el token también en el servidor; si no hay red, al menos se borra el local.
    const { error } = await supabase.auth.signOut();
    if (error) await supabase.auth.signOut({ scope: 'local' });
  }, []);

  const alExpirar = useCallback(() => {
    setCerradaPorInactividad(true);
    void cerrarSesion();
  }, [cerrarSesion]);

  const { segundosRestantes, seguirConectado } = useInactividad(session !== null, {
    limiteMs: LIMITE_MS,
    avisoMs: AVISO_MS,
    alExpirar,
  });

  return (
    <SesionContext.Provider
      value={{
        session,
        cargando,
        cerrarSesion,
        segundosParaCerrar: segundosRestantes,
        seguirConectado,
        cerradaPorInactividad,
      }}
    >
      {children}
    </SesionContext.Provider>
  );
}
