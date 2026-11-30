import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { graphql, HttpResponse } from 'msw'
import { server } from '../../mocks/server'
import { guardarPlan, registrarPeticiones, renderApp } from '../../test/utilidades'

const columnaVuelos = () => screen.getByRole('heading', { name: /vuelos desde santiago/i }).parentElement
const columnaHoteles = () => screen.getByRole('heading', { name: /hoteles/i }).parentElement
const precios = (columna) => within(columna).getAllByText(/^\$/).map((p) => p.textContent)

// Espera a que carguen el destino (REST) y sus vuelos y hoteles (GraphQL)
async function abrirDestino(id) {
  renderApp(`/destinos/${id}`)
  await screen.findByRole('heading', { name: /vuelos desde santiago/i })
}

describe('Detalle de destino (REST + GraphQL)', () => {
  test('muestra el destino por REST y sus vuelos y hoteles por GraphQL en una sola consulta', async () => {
    const peticiones = registrarPeticiones()
    renderApp('/destinos/cusco')

    expect(await screen.findByRole('heading', { name: 'Cusco', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Machu Picchu')).toBeInTheDocument()
    expect(screen.getByText('Consultando vuelos y hoteles disponibles...')).toBeInTheDocument()

    await screen.findByRole('heading', { name: /vuelos desde santiago/i })
    expect(within(columnaVuelos()).getAllByRole('article')).toHaveLength(3)
    expect(within(columnaHoteles()).getAllByRole('article')).toHaveLength(2)
    expect(screen.getAllByText('Sin disponibilidad')).toHaveLength(1) // JetSMART JA 312
    expect(document.title).toBe('Cusco | Rumbo Viajes')

    expect(peticiones).toEqual(['REST /api/destinos/cusco', 'GraphQL OpcionesDestino'])
  })

  test('ordena por precio y filtra las opciones sin disponibilidad', async () => {
    const usuario = userEvent.setup()
    await abrirDestino('cusco')
    expect(precios(columnaVuelos())).toEqual(['$198.000', '$245.000', '$289.000'])

    await usuario.selectOptions(screen.getByLabelText('Ordenar por precio'), 'mayor')
    expect(precios(columnaVuelos())).toEqual(['$289.000', '$245.000', '$198.000'])

    await usuario.click(screen.getByLabelText('Solo con disponibilidad'))
    expect(within(columnaVuelos()).getAllByRole('article')).toHaveLength(2)
  })

  test('elegir vuelo y hotel actualiza la barra del plan y el contador del menú', async () => {
    const usuario = userEvent.setup()
    await abrirDestino('cusco')

    // el más barato (JetSMART) está agotado: su botón está deshabilitado y no hace nada
    const [botonAgotado, botonDisponible] = within(columnaVuelos()).getAllByRole('button', { name: 'Elegir' })
    expect(botonAgotado).toBeDisabled()
    await usuario.click(botonDisponible)
    const barra = screen.getByText(/vuelo elegido/).closest('[role="status"]')
    expect(barra).toHaveTextContent('Tu viaje a Cusco: ✈️ vuelo elegido · 🏨 falta hotel')
    expect(screen.getByLabelText('1 elementos en el plan')).toBeInTheDocument()

    await usuario.click(within(columnaHoteles()).getAllByRole('button', { name: 'Elegir' })[0])
    expect(screen.getByLabelText('2 elementos en el plan')).toBeInTheDocument()
    expect(within(columnaVuelos()).getByRole('button', { name: '✓ Elegido' })).toBeDisabled()

    await usuario.click(screen.getByRole('link', { name: 'Ver mi viaje →' }))
    expect(screen.getByRole('heading', { name: 'Mi viaje a Cusco' })).toBeInTheDocument()
  })

  test('avisa si ya existe un plan para otro destino', async () => {
    guardarPlan({ destino: { id: 'madrid', ciudad: 'Madrid', pais: 'España' }, vuelo: { id: 'V601', precio: 1 } })
    await abrirDestino('cusco')
    expect(screen.getByText(/Ya tienes un plan para/)).toHaveTextContent('Madrid')
  })

  test('Tokio: todo sin disponibilidad, los botones Elegir quedan deshabilitados', async () => {
    await abrirDestino('tokio')
    screen.getAllByRole('button', { name: 'Elegir' }).forEach((boton) => expect(boton).toBeDisabled())
  })

  test('Isla de Pascua: el destino carga por REST, el error de GraphQL se muestra y Reintentar vuelve a consultar', async () => {
    const usuario = userEvent.setup()
    const peticiones = registrarPeticiones()
    renderApp('/destinos/isla-de-pascua')

    expect(await screen.findByRole('heading', { name: 'Isla de Pascua', level: 1 })).toBeInTheDocument()
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Isla de Pascua no está respondiendo')

    await usuario.click(within(alerta).getByRole('button', { name: /reintentar/i }))
    await waitFor(() => expect(peticiones.filter((p) => p === 'GraphQL OpcionesDestino')).toHaveLength(2))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  test('destino inexistente: 404 del servicio REST, sin botón Reintentar', async () => {
    renderApp('/destinos/atlantida')
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('El destino "atlantida" no existe')
    expect(within(alerta).queryByRole('button')).not.toBeInTheDocument()
  })

  test('si falla la actualización de la disponibilidad, se conservan los datos con un aviso', async () => {
    const usuario = userEvent.setup()
    await abrirDestino('roma')

    server.use(graphql.query('OpcionesDestino', () => HttpResponse.json({ errors: [{ message: 'Sistema en mantención' }] })))
    await usuario.click(screen.getAllByRole('button', { name: 'Actualizar ahora' }).at(-1))

    expect(await screen.findByText(/No pudimos actualizar la disponibilidad/)).toHaveTextContent('Sistema en mantención')
    expect(within(columnaVuelos()).getAllByRole('article')).toHaveLength(1) // los datos siguen visibles
  })

  test('revalida la disponibilidad a los 5 minutos si la vista sigue abierta', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] })
    const peticiones = registrarPeticiones()
    await abrirDestino('madrid')

    await act(() => jest.advanceTimersByTimeAsync(5 * 60 * 1000))
    await waitFor(() => expect(peticiones.filter((p) => p === 'GraphQL OpcionesDestino')).toHaveLength(2))
    expect(within(columnaVuelos()).getAllByRole('article')).toHaveLength(2)
    jest.useRealTimers()
  })
})
