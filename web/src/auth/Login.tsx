import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Boton from '../components/Boton';
import BotonTema from '../components/BotonTema';
import { supabase } from '../supabase';
import { useSesion } from './sesion';
import './Login.css';

// RNF-01: etiquetas visibles, manejo completo por teclado (Enter envía), contraste alto.
// RNF-02: el error es comprensible y NO borra lo que la persona escribió.
const MENSAJE_BLOQUEO = 'Demasiados intentos. Podrás volver a intentarlo cuando termine la cuenta regresiva.';
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false); // permite ver la contraseña para detectar errores al escribir
  const [mayusculas, setMayusculas] = useState(false); // aviso de Bloq Mayús activado
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { cerradaPorInactividad } = useSesion();
  // Tras varios intentos fallidos se pide esperar un poco (Supabase también limita en el servidor).
  const fallos = useRef(0);
  const [bloqueadoHasta, setBloqueadoHasta] = useState(0); // instante (ms) en que termina la pausa; 0 = sin pausa
  const [ahora, setAhora] = useState(0);
  const segundosEspera = bloqueadoHasta > 0 ? Math.max(0, Math.ceil((bloqueadoHasta - ahora) / 1000)) : 0;

  // Mientras dura la pausa, actualiza la cuenta regresiva cada medio segundo.
  useEffect(() => {
    if (bloqueadoHasta === 0) return;
    const reloj = window.setInterval(() => {
      const t = Date.now();
      setAhora(t);
      if (t >= bloqueadoHasta) {
        window.clearInterval(reloj);
        setBloqueadoHasta(0);
        setError((actual) => (actual === MENSAJE_BLOQUEO ? '' : actual));
      }
    }, 500);
    return () => window.clearInterval(reloj);
  }, [bloqueadoHasta]);

  const campoCorreo = useRef<HTMLInputElement>(null);
  const campoClave = useRef<HTMLInputElement>(null);

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando || segundosEspera > 0) return; // evita doble envío y respeta la pausa
    setError('');

    const correoLimpio = correo.trim();
    if (!correoLimpio || !clave) {
      setError('Escribe tu correo y tu contraseña.');
      (correoLimpio ? campoClave : campoCorreo).current?.focus();
      return;
    }
    if (!FORMATO_CORREO.test(correoLimpio)) {
      setError('Revisa tu correo: parece que le falta algo (por ejemplo, @ o el dominio).');
      campoCorreo.current?.focus();
      return;
    }

    setEnviando(true);
    try {
      const { error: fallo } = await supabase.auth.signInWithPassword({
        email: correoLimpio,
        password: clave,
      });
      if (!fallo) {
        fallos.current = 0;
      } else {
        // Sin conexión o servidor caído no es lo mismo que una contraseña incorrecta.
        const esDeRed = fallo.status === undefined || fallo.status === 0 || fallo.status >= 500;
        if (!esDeRed && ++fallos.current >= 5) {
          const ahoraMs = Date.now();
          fallos.current = 0;
          setAhora(ahoraMs);
          setBloqueadoHasta(ahoraMs + 30_000);
          setError(MENSAJE_BLOQUEO);
          return; // el mensaje de bloqueo sustituye al de "incorrectos"
        }
        setError(
          esDeRed
            ? 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'
            : 'Correo o contraseña incorrectos. Usa «Mostrar» para revisar lo que escribiste.',
        );
        campoClave.current?.focus();
        campoClave.current?.select();
      }
    } catch {
      setError('No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  // Detecta Bloq Mayús mientras se escribe la contraseña (error muy común).
  function revisarMayusculas(e: KeyboardEvent<HTMLInputElement>) {
    setMayusculas(e.getModifierState('CapsLock'));
  }

  return (
    <main className="login">
      <div className="login-tema">
        <BotonTema />
      </div>
      <h1>ReCircula Campus</h1>
      <form onSubmit={entrar} noValidate aria-describedby={error ? 'error-login' : undefined}>
        <h2>Iniciar sesión</h2>

        <label htmlFor="login-correo">Correo electrónico</label>
        <input
          ref={campoCorreo}
          id="login-correo"
          type="email"
          autoComplete="username"
          autoFocus
          autoCapitalize="none"
          spellCheck={false}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          aria-invalid={error ? true : undefined}
        />

        <label htmlFor="login-clave">Contraseña</label>
        <div className="login-clave">
          <input
            ref={campoClave}
            id="login-clave"
            type={verClave ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            onKeyDown={revisarMayusculas}
            onKeyUp={revisarMayusculas}
            onBlur={() => setMayusculas(false)}
            aria-invalid={error ? true : undefined}
            aria-describedby={mayusculas ? 'aviso-mayusculas' : undefined}
          />
          <Boton
            variante="secundario"
            onClick={() => setVerClave((v) => !v)}
            aria-pressed={verClave}
            aria-controls="login-clave"
          >
            {verClave ? 'Ocultar' : 'Mostrar'}
          </Boton>
        </div>

        {mayusculas && (
          <p id="aviso-mayusculas" role="status" className="login-aviso">
            Bloq Mayús está activado.
          </p>
        )}

        {cerradaPorInactividad && !error && (
          <p role="status" className="login-aviso">
            Tu sesión se cerró por inactividad. Inicia sesión de nuevo.
          </p>
        )}

        {error && (
          <p id="error-login" role="alert" className="login-error">
            {error}
          </p>
        )}

        <Boton type="submit" className="boton-bloque" disabled={enviando || segundosEspera > 0}>
          {enviando ? 'Entrando…' : segundosEspera > 0 ? `Espera ${segundosEspera} s` : 'Entrar'}
        </Boton>
      </form>
    </main>
  );
}