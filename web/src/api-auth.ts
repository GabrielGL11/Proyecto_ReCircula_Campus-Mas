import { supabase } from './supabase';

// Error de la API con el código HTTP y los mensajes en español que ya manda el servidor.
export class ErrorApi extends Error {
  readonly estado: number;
  readonly mensajes: string[];
  constructor(estado: number, mensajes: string[]) {
    super(mensajes.join(' '));
    this.estado = estado;
    this.mensajes = mensajes;
  }
}

// fetch que agrega el token de la sesión. Úsalo en lugar de fetch en api.ts:
//   apiFetch<Recurso[]>('/recursos?categoria=cable')
//   apiFetch<Solicitud>('/solicitudes', { method: 'POST', body: JSON.stringify({...}) })
export async function apiFetch<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const encabezados = new Headers(opciones.headers);
  if (opciones.body && !encabezados.has('Content-Type')) {
    encabezados.set('Content-Type', 'application/json');
  }
  if (token) encabezados.set('Authorization', `Bearer ${token}`);

  // Si el servidor no responde en 20 s se corta (antes la pantalla podía quedarse cargando para siempre).
  const corte = new AbortController();
  const temporizador = setTimeout(() => corte.abort(), 20_000);
  opciones.signal?.addEventListener('abort', () => corte.abort(), { once: true });

  // El proxy de Vite envía /api/* a http://localhost:4200
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api${ruta}`, { ...opciones, headers: encabezados, signal: corte.signal });
  } catch (error) {
    if (corte.signal.aborted && !opciones.signal?.aborted) {
      throw new ErrorApi(0, ['El servidor tardó demasiado en responder. Inténtalo de nuevo.']);
    }
    throw error;
  } finally {
    clearTimeout(temporizador);
  }

  // Token vencido o revocado: se cierra la sesión para volver al login en vez de mostrar errores sueltos.
  if (respuesta.status === 401 && token) {
    void supabase.auth.signOut({ scope: 'local' });
  }

  if (!respuesta.ok) {
    let mensajes = ['Ocurrió un error. Inténtalo de nuevo.'];
    try {
      const cuerpo = await respuesta.json();
      if (Array.isArray(cuerpo.message)) mensajes = cuerpo.message;
      else if (typeof cuerpo.message === 'string') mensajes = [cuerpo.message];
    } catch {
      /* la respuesta no era JSON: se deja el mensaje genérico */
    }
    // Un error 5xx es del servidor (p. ej. "Internal server error", en inglés): no se le enseña a la persona.
    if (respuesta.status >= 500) mensajes = ['Ocurrió un error en el servidor. Inténtalo de nuevo en unos minutos.'];
    throw new ErrorApi(respuesta.status, mensajes);
  }
  return (respuesta.status === 204 ? undefined : await respuesta.json()) as T;
}
