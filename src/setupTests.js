import '@testing-library/jest-dom'
import { cleanup } from '@testing-library/react'
import { server } from './mocks/server'
import { configMock } from './mocks/config'
import { reiniciarDisponibilidad } from './mocks/data'
import { vaciarCache } from './services/api'

// Sin retraso artificial en el mock: las pruebas no necesitan ver el indicador por 700 ms
configMock.retrasoMs = 0

// jsdom no implementa scrollTo (lo usa VolverArriba al cambiar de ruta)
window.scrollTo = jest.fn()

const fetchOriginal = globalThis.fetch

beforeAll(() => {
  // Cualquier petición que no tenga handler hace fallar la prueba
  server.listen({ onUnhandledRequest: 'error' })

  // En el navegador, fetch('/api/destinos') se resuelve contra la página actual.
  // El fetch de Node no acepta rutas relativas, así que se completan con location (http://localhost/).
  const fetchInterceptado = globalThis.fetch
  globalThis.fetch = (recurso, opciones) =>
    fetchInterceptado(typeof recurso === 'string' ? new URL(recurso, window.location.href).href : recurso, opciones)
})

afterEach(() => {
  cleanup()
  server.resetHandlers() // quita los handlers agregados con server.use() en una prueba
  server.events.removeAllListeners() // quita los contadores de peticiones
  vaciarCache() // caché REST vacía
  reiniciarDisponibilidad() // cupos de vuelos y hoteles como al inicio
  localStorage.clear() // plan de viaje y respaldos
  window.location.hash = ''
})

afterAll(() => {
  server.close()
  globalThis.fetch = fetchOriginal
})
