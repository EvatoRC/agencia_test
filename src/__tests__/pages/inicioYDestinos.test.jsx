import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { registrarPeticiones, renderApp } from '../../test/utilidades'

const errorDestinos = () =>
  server.use(http.get('/api/destinos', () => HttpResponse.json({ mensaje: 'Servicio de destinos caído' }, { status: 503 })))

const tarjetasDestino = () => screen.getAllByRole('link', { name: /ver vuelos y hoteles/i })

describe('Inicio', () => {
  test('muestra el hero y 3 destinos destacados obtenidos por REST', async () => {
    renderApp('/')
    expect(screen.getByRole('heading', { name: 'Planifica tu próximo viaje en tres pasos' })).toBeInTheDocument()
    expect(screen.getByText('Cargando destinos...')).toBeInTheDocument()

    await waitFor(() => expect(tarjetasDestino()).toHaveLength(3))
    expect(screen.queryByText('Cargando destinos...')).not.toBeInTheDocument()
    expect(screen.getByText(/Actualizado hoy a las/)).toBeInTheDocument()
    expect(document.title).toBe('Inicio | Rumbo Viajes')
  })

  test('sin servicio y sin respaldo: mensaje de error con Reintentar que recupera los datos', async () => {
    errorDestinos()
    renderApp('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('Servicio de destinos caído')

    server.resetHandlers() // el servicio vuelve
    await userEvent.click(screen.getByRole('button', { name: /reintentar/i }))
    await waitFor(() => expect(tarjetasDestino()).toHaveLength(3))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  test('sin servicio pero con respaldo: muestra la copia guardada con su fecha y Reintentar', async () => {
    const destino = { id: 'cusco', ciudad: 'Cusco', pais: 'Perú', region: 'Sudamérica', icono: '🏔️', color: '#000', descripcion: '', actividades: [] }
    localStorage.setItem('respaldoDestinos', JSON.stringify({ datos: [destino], fecha: Date.now() - 60 * 1000 }))
    errorDestinos()
    renderApp('/')

    const aviso = await screen.findByText(/No pudimos actualizar los destinos/)
    expect(aviso).toHaveTextContent('la última copia guardada, de hoy a las')
    expect(screen.getByRole('button', { name: /reintentar/i })).toBeInTheDocument()
    expect(tarjetasDestino()).toHaveLength(1)
  })
})

describe('Destinos', () => {
  test('lista los 9 destinos y filtra por texto y región sin hacer nuevas peticiones', async () => {
    const usuario = userEvent.setup()
    const peticiones = registrarPeticiones()
    renderApp('/destinos')
    await waitFor(() => expect(tarjetasDestino()).toHaveLength(9))

    const buscador = screen.getByLabelText('Buscar destino')
    await usuario.type(buscador, 'peru') // sin tilde: igual encuentra "Perú"
    expect(tarjetasDestino()).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Cusco' })).toBeInTheDocument()

    await usuario.clear(buscador)
    await usuario.type(buscador, 'coliseo') // busca también en las actividades
    expect(screen.getByRole('heading', { name: 'Roma' })).toBeInTheDocument()

    await usuario.clear(buscador)
    await usuario.click(screen.getByRole('button', { name: 'Europa' }))
    const ciudades = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(ciudades).toEqual(['Madrid', 'Roma'])

    await usuario.type(buscador, 'xyz')
    expect(screen.getByText('No encontramos destinos que coincidan con tu búsqueda.')).toBeInTheDocument()

    expect(peticiones).toEqual(['REST /api/destinos']) // filtrar no consulta la API
  })

  test('respuesta ilegible: lo explica como problema de formato, no de conexión', async () => {
    renderApp('/destinos?simular=json')
    const alerta = await screen.findByRole('alert')
    expect(within(alerta).getByRole('heading')).toHaveTextContent('No pudimos leer la respuesta del servidor')
    expect(alerta).toHaveTextContent('La conexión funciona')
  })

  test('Inicio y Destinos comparten la caché: navegar entre ambas no repite la consulta', async () => {
    const usuario = userEvent.setup()
    const peticiones = registrarPeticiones()
    renderApp('/')
    await waitFor(() => expect(tarjetasDestino()).toHaveLength(3))

    await usuario.click(screen.getByRole('link', { name: 'Destinos' }))
    expect(tarjetasDestino()).toHaveLength(9) // al instante, sin "Cargando"
    await usuario.click(screen.getByRole('link', { name: 'Inicio' }))
    await usuario.click(screen.getByRole('link', { name: 'Destinos' }))

    expect(peticiones).toEqual(['REST /api/destinos'])
  })
})
