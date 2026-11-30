import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { ApolloProvider } from '@apollo/client/react'
import { crearClienteApollo } from '../graphql/cliente'
import PlanViajeProvider from '../context/PlanViajeProvider'
import App from '../App'
import { server } from '../mocks/server'

// Renderiza la aplicación completa en una ruta, con los mismos proveedores que main.jsx.
// MemoryRouter reemplaza a HashRouter: las rutas viven en memoria, sin depender del navegador.
// "ruta" puede ser un arreglo para simular un historial (la última es la actual).
// Cada llamada usa un cliente Apollo nuevo (caché vacía).
export function renderApp(ruta = '/') {
  const historial = Array.isArray(ruta) ? ruta : [ruta]
  return render(
    <MemoryRouter initialEntries={historial} initialIndex={historial.length - 1}>
      <ApolloProvider client={crearClienteApollo()}>
        <PlanViajeProvider>
          <App />
        </PlanViajeProvider>
      </ApolloProvider>
    </MemoryRouter>
  )
}

// Envuelve un componente suelto con router, Apollo y plan de viaje
export function renderConProveedores(componente, { ruta = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <ApolloProvider client={crearClienteApollo()}>
        <PlanViajeProvider>{componente}</PlanViajeProvider>
      </ApolloProvider>
    </MemoryRouter>
  )
}

// Deja un plan de viaje guardado, como si la persona ya hubiera elegido antes
export function guardarPlan(plan) {
  localStorage.setItem('planViaje', JSON.stringify({ noches: 5, pasajeros: 2, ...plan }))
}

// Registra cada petición que recibe el servidor MSW: "REST /api/destinos" o "GraphQL OpcionesDestino".
// Sirve para comprobar que la aplicación no repite consultas.
export function registrarPeticiones() {
  const peticiones = []
  server.events.on('request:start', async ({ request }) => {
    const url = new URL(request.url)
    if (url.pathname === '/graphql') {
      const cuerpo = await request.clone().json()
      peticiones.push(`GraphQL ${cuerpo.operationName}`)
    } else {
      peticiones.push(`REST ${url.pathname}${url.search}`)
    }
  })
  return peticiones
}
