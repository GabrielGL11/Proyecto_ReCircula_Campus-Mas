# ReCircula Campus: Web

Frontend de ReCircula Campus: **React 19 + TypeScript + Vite**. Login con Supabase Auth, token en cada petición a la API y pantallas según el rol (solicitante, propietario o coordinador).

## Cómo ejecutarla

```bash
cd web
cp .env.example .env     # VITE_SUPABASE_URL y VITE_SUPABASE_KEY (clave publishable)
npm install
npm run dev              # http://localhost:5173 (las llamadas a /api van al proxy de Vite → http://localhost:4200)
npm run build            # tsc -b && vite build
npm run lint             # oxlint
```

La API debe estar corriendo (`../api`). `VITE_INACTIVIDAD_MINUTOS` es opcional (mínimo 2, por defecto 15).

## Estructura

```text
src/
├── main.tsx                 # arranque: estilos, sesión y App
├── App.tsx                  # solo arma la página: encabezado + las secciones que le tocan al rol
├── api.ts, api-auth.ts      # llamadas a la API (tipos + fetch con token) y cliente de Supabase
├── auth/                    # login, sesión, cierre por inactividad
├── components/              # piezas reutilizables sin lógica de negocio
│   ├── Boton.tsx                # el ÚNICO botón de la aplicación
│   ├── Lista.tsx                # Lista, Fila, Estado (etiqueta) y Vacio
│   ├── Mensajes.tsx             # ErroresLista, MensajeError, MensajeOk
│   ├── Carga.tsx                # "Cargando…" y "No se pudo cargar" con Reintentar
│   ├── BotonTema.tsx            # alterna modo claro / oscuro
│   └── Seccion.tsx              # título numerado + contenido
├── features/                # una carpeta por función, cada una con sus datos y su estado
│   ├── impacto/         PanelImpacto                                 (HU-10)
│   ├── recursos/        PublicarRecurso, Catalogo, FiltrosCatalogo,
│   │                    FormularioFechas, FormularioAveria, useCatalogo  (HU-01, 02, 03, 06, 07)
│   ├── solicitudes/     SolicitudesPorDecidir, PrestamosConfirmados, MisSolicitudes  (HU-03, 04, 05)
│   ├── espera/          MiListaEspera                                (HU-07)
│   ├── mantenimiento/   Mantenimiento                                (HU-11)
│   └── ordenes/         OrdenesReparacion, HistorialOrden            (HU-08)
├── hooks/                   # lógica compartida
│   ├── useDatos.ts              # carga un bloque de datos y lo recarga cuando se le avisa
│   ├── refresco.tsx             # aviso entre secciones: refrescar('catalogo', 'pendientes'…)
│   ├── useAccion.ts             # ocupado + errores + mensaje de éxito de cualquier acción
│   ├── useTema.ts               # tema claro u oscuro
│   └── useUsuario.ts            # quién eres y qué rol tienes (GET /auth/yo)
├── utils/                   # formato.ts (fechas, categorías, mensajes), permisos.ts (qué ve cada rol) y tema.ts (claro/oscuro)
└── styles/                  # tokens.css (variables), base.css, componentes.css, paginas.css
```

### Cómo se reparte el estado

- **Estado local**: cada sección guarda lo suyo (el formulario que escribes, qué fila está en curso). Nada de un único componente con 60 `useState`.
- **Datos del servidor**: `useDatos(tema, obtener, inicial)` los carga y gestiona «cargando», «error» y respuestas que llegan desordenadas.
- **Avisos entre secciones**: las secciones no se llaman entre sí. Cuando una acción cambia algo, avisa con `refrescar(...)` (por ejemplo, aprobar una solicitud hace `refrescar('pendientes', 'catalogo', 'confirmadas')`) y las secciones interesadas se recargan solas.
- **Sesión y usuario**: `SesionProvider` (Supabase) y `useUsuario`; `utils/permisos.ts` decide qué secciones se muestran. Ocultar una pantalla es solo comodidad: la regla de verdad está en la API y en la base.

Para añadir una sección: crea `features/<tema>/MiSeccion.tsx` con `useDatos`, `Seccion`, `Lista`/`Fila` y `Boton`, y agrégala en `App.tsx` bajo el permiso que corresponda.

## Guía de interfaz (para que todo se vea igual)

**Botones.** Siempre `<Boton>`; nunca `<button>` suelto ni estilos propios.

| Variante | Cuándo |
|---|---|
| `primario` (azul marino relleno) | La acción principal de la fila o del formulario: Solicitar, Aprobar, Registrar devolución, Abrir orden, Enviar… |
| `secundario` (borde azul marino, fondo blanco) | Alternativas y apoyo: Rechazar, Cancelar, Historial, Reportar avería, Lista de espera, Limpiar, Cerrar sesión |

Todos miden lo mismo (alto 2,5 rem; 2,75 rem en el móvil), usan la misma letra y radio, y los de una fila comparten ancho mínimo. Los botones deshabilitados se ven apagados.

**Etiquetas de estado** (`<Estado>`): píldoras redondeadas sin relieve, para que no se confundan con botones. Los colores salen de `styles/componentes.css`.

**Filas** (`<Lista>` + `<Fila>`): título y detalle a la izquierda, estado y botones a la derecha. En el móvil los botones pasan a una línea propia y se reparten el ancho.

**Mensajes**: errores con `role="alert"` y listas de mensajes; éxito en una región `aria-live`; todos con el mismo estilo.

**Colores y medidas** salen de `styles/tokens.css`: cambiar un valor ahí cambia toda la aplicación.

**Modo oscuro.** El botón «Modo oscuro» / «Modo claro» está en el login y en el encabezado. La primera vez usa la preferencia del sistema; después recuerda la elección (`localStorage`, clave `recircula-tema`). Funciona con una segunda paleta en `tokens.css` (`:root[data-tema='oscuro']`): ningún componente lleva colores fijos, y las parejas texto/fondo mantienen contraste 4,5:1 o más. La lógica está en `utils/tema.ts`, `hooks/useTema.ts` y `components/BotonTema.tsx`. Si agregas un color nuevo, defínelo como variable en las dos paletas.

## Móvil y accesibilidad

- `viewport` configurado, maquetación con `flex`/`grid` que se adapta (sin anchos fijos) y punto de corte a 640 px.
- Campos a 16 px (iOS no hace zoom al enfocarlos) y controles de 44 px de alto en pantallas pequeñas.
- Etiquetas visibles, contraste 4,5:1, foco visible y manejo completo por teclado (RNF-01).
- Pendiente: revisarlo en un móvil real y volver a pasar Lighthouse tras el rediseño.

## Pruebas

La web no tiene pruebas automáticas; se verifica a mano y con `npm run build` (TypeScript estricto: falla si hay variables sin usar). La API sí tiene pruebas (ver [`../api/README.md`](../api/README.md)).
