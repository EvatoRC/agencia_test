# Rumbo Viajes — Agencia de viajes con React, REST y GraphQL

Actividad sumativa semana 5: **"Integrando nuestro frontend con backend"**.

Aplicación React para una agencia de viajes donde se puede elegir un destino, comparar sus vuelos y hoteles (con precios, fechas y disponibilidad) y armar un plan de viaje con su total.

- **Destinos** → API **REST** mock (país, región y actividades populares)
- **Vuelos y hoteles** → API **GraphQL** mock, consumida con **Apollo Client**
- **Navegación** → **React Router**
- **Backend mock** → **MSW (Mock Service Worker)**, que atiende REST y GraphQL al mismo tiempo


## Tecnologías

React 19 · Vite · React Router · Apollo Client 4 · GraphQL · MSW 2 · ESLint · gh-pages · Jest · React Testing Library

## Cómo ejecutar

```bash
npm install
npm run dev
```

Abrir http://localhost:5173. Al cargar, la consola del navegador muestra `[MSW] Mocking enabled.`

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Genera el sitio en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Ejecuta las pruebas unitarias |
| `npm test -- --coverage` | Pruebas + reporte de cobertura |
| `npm run deploy` | Genera el build y lo publica en la rama `gh-pages` |

## Estructura

```
src/
├── mocks/
│   ├── data.js          # Datos simulados: destinos, vuelos y hoteles
│   ├── schema.js        # Esquema GraphQL y resolvers
│   ├── handlers.js      # Handlers MSW: REST (/api/...) y GraphQL (/graphql)
│   ├── config.js        # Retraso del mock (700 ms en el navegador, 0 en pruebas)
│   ├── browser.js       # MSW para el navegador (service worker)
│   └── server.js        # MSW para las pruebas (Node)
├── services/api.js      # Cliente REST: fetch, caché, timeout y errores
├── graphql/
│   ├── cliente.js       # ApolloClient + InMemoryCache
│   ├── consultas.js     # Queries y mutation (gql)
│   └── errores.js       # Traduce errores de Apollo a mensajes claros
├── context/             # Estado global del plan de viaje
├── hooks/               # useApi (REST), usePlanViaje, useTitulo
├── components/          # Componentes reutilizables (tarjetas, carga, errores, layout)
├── pages/               # Una vista por ruta
├── utils/formato.js     # Precios, fechas y cálculo del total
├── __tests__/           # Pruebas unitarias (Jest + React Testing Library)
├── test/utilidades.jsx  # Ayudas para las pruebas (renderApp, registrarPeticiones)
└── setupTests.js        # Configuración común de las pruebas (MSW, limpieza)
```

## API REST mock

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/api/destinos` | Lista de destinos: ciudad, país, región, descripción y actividades populares |
| GET | `/api/destinos/:id` | Un destino (`404` si no existe) |

Ambas aceptan `?simular=404`, `?simular=500` o `?simular=json` (responde 200 con un cuerpo que no es JSON) para probar errores. Por ejemplo, `/#/destinos?simular=json`.

## API GraphQL mock

Todas las operaciones van por `POST /graphql`. El mock ejecuta las consultas contra un esquema real (`src/mocks/schema.js`) con la librería `graphql`, así que valida la consulta y responde **solo los campos pedidos**, como un servidor de verdad.

```graphql
type Query {
  disponibilidad(destinoId: ID!): Disponibilidad!   # vuelos + hoteles + consultadoEn
  vuelos(destinoId: ID!): [Vuelo!]!
  hoteles(destinoId: ID!): [Hotel!]!
  vuelo(id: ID!): Vuelo
  hotel(id: ID!): Hotel
}

type Mutation {
  crearReserva(vueloId: ID, hotelId: ID, noches: Int!, pasajeros: Int!): Reserva!
}
```

| Operación | Dónde se usa | Qué pide |
|---|---|---|
| `OpcionesDestino` | Detalle de destino | Vuelos **y** hoteles del destino en **una sola petición**, solo con los campos de las tarjetas, más `consultadoEn` (hora en que el servidor entregó los datos) |
| `DetalleVuelo` | `/vuelos/:id` | Campos extra: clase, equipaje, origen, destino |
| `DetalleHotel` | `/hoteles/:id` | Campos extra: descripción, servicios, fechas con disponibilidad |
| `CrearReserva` | Mi viaje | Reserva y descuenta asientos y habitaciones |

Después de reservar, la mutation devuelve el vuelo y el hotel con su nueva disponibilidad. Apollo actualiza su caché por `id` y las listas muestran los cupos descontados **sin hacer otra consulta**.

## Rutas (React Router)

| Ruta | Vista | Fuente de datos |
|---|---|---|
| `/` | Inicio con destinos destacados | REST |
| `/destinos` | Todos los destinos, con buscador y filtro por región | REST |
| `/destinos/:idDestino` | Destino + sus vuelos y hoteles | REST + GraphQL |
| `/vuelos/:idVuelo` | Detalle de un vuelo | GraphQL |
| `/hoteles/:idHotel` | Detalle de un hotel | GraphQL |
| `/mi-viaje` | Resumen del plan, total y reserva | GraphQL (mutation) |
| `*` | Página no encontrada | — |

Se usa `HashRouter` (las URLs llevan `#`) porque GitHub Pages no sabe redirigir rutas de una SPA: con `BrowserRouter`, recargar en `/destinos/cusco` daría 404.

## Vigencia de los datos y comportamiento ante fallos

La caché REST vive en un almacén fuera de React (`services/api.js`). Las vistas lo leen con `useSyncExternalStore`, así que cada cambio (empieza una petición, llega una respuesta o un error) vuelve a renderizar la vista. Cada estado es un objeto nuevo, nunca se modifica el anterior.

En GraphQL, la hora de los datos viene **dentro de la respuesta** (`consultadoEn`), así que el render no depende de nada externo (`hooks/useConsultaVigente.js`).

### Política

| Regla | REST (destinos) | GraphQL (vuelos y hoteles) |
|---|---|---|
| **Fresco**: no se vuelve a consultar | Menos de 5 min desde la última respuesta | Menos de 5 min desde `consultadoEn` |
| **Revalidación** | Al entrar a la vista si están vencidos; si la vista sigue abierta, un temporizador consulta justo a los 5 min | Igual, con `refetch` de Apollo |
| **Mientras se revalida** | Se siguen mostrando los datos anteriores con "Actualizando..." | Igual |
| **Descarte** | Las URLs que ninguna vista está usando y tienen más de 30 min; si hay más de 30, se eliminan las más antiguas. Un 404 descarta lo guardado de esa URL | Lo maneja la caché de Apollo; los datos se revalidan con la misma regla de 5 min |
| **Respaldo** | La última lista de destinos correcta se guarda en `localStorage` con su fecha | — |

Cada vista indica de cuándo son sus datos ("Actualizado hoy a las 15:20") y tiene un botón **Actualizar ahora**.

### Qué muestra la interfaz en cada caso

| Caso | Qué se muestra | Qué dato se conserva | Cuándo se vuelve a consultar | Qué acción queda disponible |
|---|---|---|---|---|
| **Respuesta ilegible** (llega una respuesta, pero el cuerpo no es JSON válido) | "No pudimos leer la respuesta del servidor": se aclara que hay conexión y que el problema está en los datos. Ya no se confunde con un fallo de red | Los datos anteriores si los había (o el respaldo, con su fecha); si no hay nada, solo el mensaje | No se reintenta solo, para no repetir en bucle una respuesta dañada | **Reintentar** y **Ver destinos** |
| **Más de 5 min en una vista** (por ejemplo, con un destino abierto) | A los 5 min aparece "Actualizando..." sin quitar lo que se ve; al terminar, la hora se actualiza | Los datos anteriores, hasta que llegan los nuevos | Automáticamente cada 5 min mientras la vista esté abierta | **Actualizar ahora** en cualquier momento |
| **Falla una revalidación** | Aviso "No pudimos actualizar…", con el motivo y la **fecha de lo que se está viendo** | Los datos anteriores, con su fecha original | Se detiene la revalidación automática hasta que la persona reintenta, o al volver a entrar a la vista | **Reintentar** |
| **Portada sin servicio, con respaldo** | Los destinos guardados + aviso con la fecha de la copia ("18 nov, 13:56") | La copia de `localStorage` | Al pulsar Reintentar o al volver a entrar | **Reintentar** |
| **Portada sin servicio y sin respaldo** | Mensaje de error con el motivo | Nada | Al pulsar Reintentar o al volver a entrar | **Reintentar** y **Ver destinos** |
| **El recurso ya no existe (404)** | "No encontramos lo que buscas" | Se descarta lo guardado de esa URL | No aplica: repetir la consulta no cambia nada | **Ver destinos** |

### Probar fallos desde la consola

En desarrollo (`npm run dev`), el mock queda disponible en `window.msw` para cambiar respuestas sin tocar el código:

```js
// Hacer que el servicio de destinos falle
const { worker, http, graphql, HttpResponse } = window.msw
worker.use(http.get('/api/destinos', () => HttpResponse.json({ mensaje: 'Servicio caído' }, { status: 503 })))

// Respuesta GraphQL ilegible
worker.use(graphql.operation(() => new HttpResponse('<html>', { headers: { 'Content-Type': 'application/json' } })))

// Volver a la normalidad
worker.resetHandlers()
```

## Manejo de estado

- **`useState`**: filtros (búsqueda, región, orden, solo disponibles), plan de viaje, noches, pasajeros y reserva confirmada.
- **`useSyncExternalStore`**: lectura de la caché REST, para que React se entere de cada cambio.
- **`useEffect`**:
  - consulta al entrar a la vista y revalidación a los 5 min (`hooks/useApi.js` y `hooks/useConsultaVigente.js`);
  - guardar el plan en `localStorage` para no perderlo al recargar;
  - título de la pestaña en cada vista;
  - volver arriba al cambiar de ruta.
- **Context** (`PlanViajeProvider`): el plan se comparte entre todas las vistas. El contador del menú "Mi viaje" se actualiza al instante.
- **Apollo** (`useQuery`, `useMutation`): estados de carga y error de cada consulta GraphQL.

## Casos para probar

| Caso | Qué se ve |
|---|---|
| Cusco | Vuelos y hoteles con todos los estados: disponible, pocos cupos y sin disponibilidad |
| Tokio | Todo sin disponibilidad (botones deshabilitados) |
| Isla de Pascua | El destino carga por REST, pero GraphQL responde con error → mensaje + Reintentar |
| `/#/destinos/atlantida` | Error 404 del servicio REST |
| `/#/hoteles/H999` | GraphQL responde `null` → mensaje de "no encontrado" |
| `/#/destinos?simular=500` | Error 500 del servicio REST → si ya se cargaron destinos antes, se muestra la copia guardada con su fecha y Reintentar; si no, mensaje de error + Reintentar |
| `/#/destinos?simular=json` | Respuesta ilegible → "No pudimos leer la respuesta del servidor" (no se confunde con falta de conexión) |
| Reservar 9 pasajeros en un vuelo con 5 asientos | La mutation responde con error y se muestra el motivo |
| Elegir un vuelo de otro destino | Aviso: el plan anterior se reemplaza |

## Pruebas unitarias (Jest + React Testing Library)

```bash
npm test                  # ejecuta todas las pruebas
npm test -- --coverage    # ejecuta las pruebas y muestra la cobertura (igual a npm run test:cobertura)
```

El reporte de cobertura también queda en `coverage/index.html` (carpeta ignorada por git).

### Herramientas

| Herramienta | Para qué se usa |
|---|---|
| **Jest 30** | Ejecuta las pruebas, `describe`/`test`/`expect`, funciones simuladas (`jest.fn`), temporizadores falsos (`jest.useFakeTimers`) y cobertura |
| **React Testing Library** | Renderiza componentes y vistas, y los busca como lo haría una persona (por rol, texto o etiqueta) |
| **@testing-library/user-event** | Simula clics, escritura y selección en listas |
| **@testing-library/jest-dom** | Verificaciones como `toBeInTheDocument`, `toBeDisabled`, `toHaveTextContent` |
| **MSW (`msw/node`)** | Responde **todas** las peticiones REST y GraphQL de las pruebas con los **mismos handlers** que usa el navegador (`src/mocks/handlers.js`) |

No se usa `MockedProvider` de Apollo: las consultas GraphQL de las pruebas pasan por un `ApolloClient` real que llega a MSW. Así, REST y GraphQL se prueban contra el mismo backend simulado que ve la aplicación.

### Configuración

| Archivo | Qué hace |
|---|---|
| `jest.config.js` | Entorno `jest-fixed-jsdom` (simula el navegador y conserva el `fetch` nativo que MSW necesita), archivos de prueba, cobertura y **umbral mínimo de 50%**: si la cobertura baja, `npm test -- --coverage` falla |
| `babel.config.cjs` | Convierte JSX y módulos ES para Jest. Reemplaza `import.meta` (propio de Vite) por un objeto vacío |
| `src/setupTests.js` | Activa jest-dom e inicia el servidor MSW. Entre pruebas restaura handlers, vacía la caché REST, reinicia la disponibilidad del mock y limpia `localStorage` |
| `src/mocks/server.js` | `setupServer(...handlers)`: el mock para Node |
| `src/test/utilidades.jsx` | `renderApp(ruta)`, que renderiza la app con `MemoryRouter` + Apollo + plan de viaje; `guardarPlan()`; y `registrarPeticiones()`, que anota cada petición REST/GraphQL para comprobar que no se repitan |

Cobertura: se mide todo `src/`, excepto `main.jsx` (solo arranca MSW en el navegador y monta React) y `src/mocks/` (es el backend simulado, no código del frontend).

### Qué se prueba

```
src/__tests__/
├── utils/formato.test.js                 # precios, fechas, escalas, total del viaje
├── services/api.test.js                  # cliente REST: caché, errores, respaldo y descarte
├── graphql/errores.test.js               # traducción de errores de Apollo
├── hooks/useApi.test.jsx                 # estados de carga/datos/error y revalidación a los 5 min
├── context/planViaje.test.jsx            # plan de viaje: elegir, quitar, persistir
├── components/componentesSimples.test.jsx
├── components/tarjetasOpciones.test.jsx  # tarjetas de vuelo y hotel
└── pages/                                # vistas completas con React Router + MSW
    ├── inicioYDestinos.test.jsx
    ├── destinoDetalle.test.jsx
    ├── detallesVueloHotel.test.jsx
    ├── miViaje.test.jsx
    └── navegacion.test.jsx               # rutas y recorrido completo hasta reservar
```

| Área | Casos que se verifican |
|---|---|
| **Funciones puras** | Formato CLP; fecha sin hora que no se corre al día anterior; "+1 día" en vuelos nocturnos; 2 personas por habitación; total con y sin vuelo u hotel |
| **Cliente REST** | Respuesta correcta y fecha; respaldo en `localStorage`; una sola petición cuando se pide lo mismo varias veces; errores 404, 500, 400, sin conexión, **JSON ilegible** y **timeout de 8 s** (con reloj simulado); se conservan los datos si falla una actualización; descarte por antigüedad (30 min) y por cantidad (más de 30) |
| **Errores GraphQL** | Error dentro de la respuesta, respuesta ilegible, HTTP 500 y sin conexión, con consultas reales de Apollo |
| **Hook `useApi`** | Carga → datos; error sin datos; caché compartida; Reintentar; **revalidación a los 5 min** con la vista abierta y sin reintentos automáticos tras un error |
| **Plan de viaje** | Elegir vuelo y hotel; cambiar de destino reinicia el plan; quitar; noches y pasajeros; persistencia; datos guardados dañados; uso fuera del proveedor |
| **Componentes** | Disponibilidad (3 estados), estrellas, carga, mensajes de error por tipo (sin Reintentar en 404), aviso de vigencia (al día, actualizando, fallo, respaldo), tarjetas con botón Elegir habilitado, deshabilitado o elegido |
| **Vistas** | Inicio con error, respaldo y Reintentar; buscador y regiones **sin nuevas peticiones**; destino por REST + vuelos y hoteles por GraphQL **en una consulta**; orden y filtro; barra del plan y contador del menú; Tokio sin cupos; Isla de Pascua con error y Reintentar; 404; detalles de vuelo y hotel; caché de Apollo al volver; Mi viaje (total, listas, quitar, vaciar, **reserva con mutation** y error por falta de cupos) |
| **Navegación** | Cada ruta muestra su vista; menú activo; vuelve arriba al cambiar de vista; **recorrido completo**: Inicio → Destinos → Buenos Aires → elegir vuelo y hotel → Mi viaje → Reservar |

### Resultado

```
Test Suites: 12 passed, 12 total
Tests:       104 passed, 104 total
```

| Métrica | Cobertura | Requisito |
|---|---|---|
| % Stmts (sentencias) | **98,57%** | ≥ 50% ✅ |
| % Funcs (funciones) | **97,77%** | ≥ 50% ✅ |
| % Lines (líneas) | **99,66%** | ≥ 50% ✅ |
| % Branch (ramas) | 92,35% | — |

### Errores que encontraron las pruebas

1. **La caché REST borraba de inmediato los errores sin datos** de las URLs que ninguna vista usaba, porque los trataba como datos vencidos. Se corrigió: el límite de 30 minutos solo aplica a datos con fecha.
2. **En Mi viaje no se podía borrar el número de pasajeros para escribir otro.** Al borrar, el campo volvía a 1 de inmediato, así que escribir "3" dejaba "13" y terminaba en 9. Se reemplazaron los campos numéricos por listas (1–9 pasajeros, 1–30 noches), que tampoco permiten valores fuera de rango.

## Pruebas realizadas

### Funcionales

Están automatizadas con Jest y React Testing Library: ver la sección **Pruebas unitarias**.

### Diseño responsivo (Chrome, sin desborde horizontal en ninguna vista)

| Dispositivo | Ancho | Resultado |
|---|---|---|
| Celular | 375 px | ✅ Tarjetas en una columna; vuelos y hoteles apilados |
| Tablet | 768 px | ✅ |
| Escritorio | 1280 px | ✅ Vuelos y hoteles en dos columnas; resumen del plan fijo al costado |

### Compatibilidad entre navegadores

| Navegador | Versión | Sistema | Resultado | Observaciones |
|---|---|---|---|---|
| Google Chrome | | Windows | | |
| Microsoft Edge | | Windows | | |
| Mozilla Firefox | | Windows | | |
| Safari / Chrome móvil | | iOS / Android | | |

Recorrido usado en cada navegador:
1. Inicio → Destinos → buscar "roma" → filtrar por región.
2. Cusco → ordenar por precio → elegir vuelo y hotel.
3. Ver detalle de vuelo y de hotel → volver.
4. Mi viaje → cambiar pasajeros y noches → Reservar.
5. Isla de Pascua (error GraphQL) → Reintentar.
6. Recargar la página en `/mi-viaje`.

## Publicar en GitHub Pages

```bash
npm run deploy
```

Después, en GitHub ir a **Settings → Pages** y elegir la rama `gh-pages`, carpeta `/ (root)`. El mock también funciona en el sitio publicado, porque no hay backend real. `vite.config.js` usa `base: './'`, así que no hay que cambiar nada si el repositorio tiene otro nombre.
