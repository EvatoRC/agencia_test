# Rumbo Viajes — Agencia de viajes en React

Aplicación web para una agencia de viajes: se elige un destino, se comparan sus vuelos y hoteles (precios, fechas y disponibilidad) y se arma un plan de viaje con su total para reservarlo.

El backend está simulado con **MSW (Mock Service Worker)**, que atiende dos APIs al mismo tiempo:

- **REST** → destinos (país, región, descripción y actividades populares)
- **GraphQL** → vuelos, hoteles y reservas, consumidas con **Apollo Client**

🔗 **Sitio publicado:** https://evatorc.github.io/agencia_test/

## Funcionalidades

- Listado de destinos con buscador (ciudad, país o actividad, sin importar tildes) y filtro por región.
- Detalle de destino con sus vuelos y hoteles: orden por precio, filtro de disponibilidad y etiquetas de cupos ("¡Quedan 3 asientos!").
- Detalle de cada vuelo y hotel.
- Plan de viaje: vuelo + hotel, pasajeros y noches, con el total calculado. Se guarda en el navegador y no se pierde al recargar.
- Reserva con código de confirmación; los cupos se descuentan al instante.
- Indicadores de carga, mensajes de error claros con **Reintentar**, y la hora de los datos que se están viendo.

## Tecnologías

| Área | Herramientas |
|---|---|
| Aplicación | React 19 · Vite · React Router · Apollo Client · GraphQL |
| Backend simulado | MSW 2 (REST + GraphQL) |
| Pruebas unitarias | Jest · React Testing Library · user-event · jest-dom |
| Pruebas E2E | Cypress |
| Calidad de código | ESLint (reglas de React Hooks) |
| Publicación | GitHub Pages (gh-pages) |

## Instalación y ejecución

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev
```

Abrir http://localhost:5173. En la consola del navegador debe aparecer `[MSW] Mocking enabled.`

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (puerto 5173) |
| `npm run build` | Genera el sitio en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Ejecuta las pruebas unitarias |
| `npm test -- --coverage` | Pruebas unitarias + reporte de cobertura |
| `npx cypress open` | Abre Cypress (con `npm run dev` corriendo en otra consola) |
| `npm run test:e2e` | Levanta la app y ejecuta las pruebas E2E sin interfaz |
| `npm run deploy` | Publica el build en GitHub Pages |

## Estructura

```
cypress/
├── e2e/                  # Pruebas E2E (un archivo por flujo)
└── support/              # Comandos propios: cy.visitar(), cy.mock()
src/
├── mocks/                # Backend simulado
│   ├── data.js           # Destinos, vuelos y hoteles
│   ├── schema.js         # Esquema GraphQL y resolvers
│   ├── handlers.js       # Handlers REST y GraphQL
│   ├── browser.js        # MSW en el navegador
│   └── server.js         # MSW en las pruebas (Node)
├── services/api.js       # Cliente REST: caché, timeout y errores
├── graphql/              # Cliente Apollo, consultas y manejo de errores
├── context/              # Estado global del plan de viaje
├── hooks/                # useApi, useConsultaVigente, usePlanViaje, useTitulo
├── components/           # Componentes reutilizables
├── pages/                # Una vista por ruta
├── utils/                # Formato de precios y fechas, cálculo del total
├── __tests__/            # Pruebas unitarias
└── setupTests.js         # Configuración común de las pruebas
```

## APIs simuladas

### REST

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/api/destinos` | Lista de destinos |
| GET | `/api/destinos/:id` | Un destino (`404` si no existe) |

Para probar errores se puede agregar `?simular=404`, `?simular=500` o `?simular=json` (respuesta ilegible). Ejemplo: `/#/destinos?simular=500`.

### GraphQL (`POST /graphql`)

El mock ejecuta las consultas contra un esquema real, así que valida cada consulta y responde solo los campos pedidos.

| Operación | Uso |
|---|---|
| `OpcionesDestino` | Vuelos y hoteles de un destino en una sola petición |
| `DetalleVuelo` / `DetalleHotel` | Información completa de un vuelo o un hotel |
| `CrearReserva` (mutation) | Reserva y descuenta asientos y habitaciones |

## Rutas

| Ruta | Vista |
|---|---|
| `/` | Inicio con destinos destacados |
| `/destinos` | Todos los destinos |
| `/destinos/:idDestino` | Destino con sus vuelos y hoteles |
| `/vuelos/:idVuelo` | Detalle de vuelo |
| `/hoteles/:idHotel` | Detalle de hotel |
| `/mi-viaje` | Plan de viaje, total y reserva |
| `*` | Página no encontrada |

Se usa `HashRouter` (las direcciones llevan `#`) para que las rutas funcionen en GitHub Pages incluso al recargar la página.

## Manejo de datos y errores

- **Caché:** los datos se reutilizan durante 5 minutos, así que volver a una vista no repite la consulta. Al vencer, se actualizan en segundo plano sin quitar lo que se está viendo.
- **Errores:** cada tipo de fallo tiene su propio mensaje: recurso no encontrado, error del servidor, respuesta ilegible, tiempo de espera agotado o sin conexión. Cuando corresponde, se ofrece **Reintentar**.
- **Respaldo:** si el servicio de destinos falla, se muestra la última lista guardada, indicando de cuándo es.

### Escenarios de prueba incluidos en el mock

| Caso | Resultado |
|---|---|
| Cusco | Opciones disponibles, con pocos cupos y agotadas |
| Tokio | Todo sin disponibilidad |
| Isla de Pascua | El servicio GraphQL responde con error |
| `/#/destinos/atlantida` | Destino inexistente (404) |
| Reservar más pasajeros que asientos | La reserva se rechaza y se explica el motivo |

## Calidad

### Pruebas unitarias (Jest + React Testing Library)

```bash
npm test -- --coverage
```

- Las pruebas usan **MSW** con los mismos handlers que la aplicación, así que todas las integraciones REST y GraphQL se prueban contra el mismo backend simulado.
- Cubren funciones utilitarias, el cliente REST (caché, errores, respaldo), los hooks, el estado del plan, los componentes y las vistas completas con React Router, incluido el recorrido hasta reservar.
- La cobertura mínima está configurada en `jest.config.js`: si baja, el comando falla.

| Métrica | Cobertura |
|---|---|
| Sentencias (Stmts) | 98,57% |
| Funciones (Funcs) | 97,77% |
| Líneas (Lines) | 99,66% |
| Ramas (Branch) | 92,35% |

### Pruebas E2E (Cypress)

```bash
# Opción 1: con interfaz (dos consolas)
npm run dev
npx cypress open        # elegir E2E Testing → Chrome

# Opción 2: sin interfaz (una consola)
npm run test:e2e
```

Las pruebas usan atributos `data-cy` como selectores, para que no se rompan si cambia el diseño o un texto.

| Archivo | Flujo |
|---|---|
| `1-navegacion.cy.js` | Portada, menú y página 404 |
| `2-buscar-destinos.cy.js` | Búsqueda por texto y filtro por región |
| `3-comparar-vuelos-hoteles.cy.js` | Destino (REST) con vuelos y hoteles (GraphQL), orden, filtro y detalle |
| `4-reservar-viaje.cy.js` | Armar el plan, ajustar pasajeros y noches, reservar; plan guardado al recargar; reserva sin cupos |
| `5-errores.cy.js` | Caída del servicio y Reintentar, error GraphQL, 404 y respuesta ilegible |

### Linting (ESLint)

```bash
npm run lint
```

Revisa la aplicación, las pruebas de Jest, las de Cypress y los archivos de configuración, con las reglas recomendadas de JavaScript y de React Hooks.

## Publicación

```bash
npm run deploy
```

Luego, en GitHub: **Settings → Pages → Branch: `gh-pages` / `(root)`**.
