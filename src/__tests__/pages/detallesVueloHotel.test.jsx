import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { registrarPeticiones, renderApp } from '../../test/utilidades'

describe('Detalle de vuelo (GraphQL)', () => {
  test('muestra los campos extra del vuelo y permite elegirlo', async () => {
    const usuario = userEvent.setup()
    renderApp('/vuelos/V601')

    expect(screen.getByText('Cargando detalle del vuelo...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '✈️ Iberia IB 6830' })).toBeInTheDocument()
    expect(screen.getByText('Santiago (SCL) → Madrid, España')).toBeInTheDocument()
    expect(screen.getByText('Maleta 23 kg')).toBeInTheDocument()
    expect(screen.getByText('Económica')).toBeInTheDocument()
    expect(screen.getByText(/\(hora local\)/)).toBeInTheDocument()
    expect(document.title).toBe('Vuelo IB 6830 | Rumbo Viajes')

    await usuario.click(screen.getByRole('button', { name: 'Elegir este vuelo' }))
    expect(screen.getByRole('button', { name: '✓ Vuelo elegido' })).toBeDisabled()
    expect(screen.getByLabelText('1 elementos en el plan')).toBeInTheDocument()
  })

  test('vuelo inexistente: GraphQL responde null y se muestra "no encontrado"', async () => {
    renderApp('/vuelos/V999')
    expect(await screen.findByRole('alert')).toHaveTextContent('No existe el vuelo V999')
  })

  test('Volver regresa a la vista anterior', async () => {
    const usuario = userEvent.setup()
    renderApp(['/destinos', '/vuelos/V101'])
    await usuario.click(await screen.findByRole('button', { name: '← Volver' }))
    expect(screen.getByRole('heading', { name: 'Destinos', level: 1 })).toBeInTheDocument()
  })
})

describe('Detalle de hotel (GraphQL)', () => {
  test('muestra descripción, servicios y fechas con disponibilidad, y permite elegirlo', async () => {
    const usuario = userEvent.setup()
    renderApp('/hoteles/H101')

    expect(await screen.findByRole('heading', { name: '🏨 Casa Andina San Blas' })).toBeInTheDocument()
    expect(screen.getByText('Oxígeno para la altura')).toBeInTheDocument()
    expect(screen.getByText(/Del .*1 dic.* al .*31 mar/i)).toBeInTheDocument()
    expect(screen.getByText('6 habitaciones disponibles')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Elegir este hotel' }))
    expect(screen.getByRole('button', { name: '✓ Hotel elegido' })).toBeDisabled()
  })

  test('hotel inexistente: mensaje de "no encontrado"', async () => {
    renderApp('/hoteles/H999')
    expect(await screen.findByRole('alert')).toHaveTextContent('No existe el hotel H999')
  })

  test('volver al detalle ya visitado no repite la consulta (caché de Apollo)', async () => {
    const usuario = userEvent.setup()
    const peticiones = registrarPeticiones()
    renderApp(['/destinos/cusco', '/hoteles/H101'])
    await screen.findByRole('heading', { name: '🏨 Casa Andina San Blas' })

    await usuario.click(screen.getByRole('button', { name: '← Volver' }))
    await screen.findByRole('heading', { name: /vuelos desde santiago/i })
    await usuario.click(screen.getAllByRole('link', { name: 'Ver detalle' }).at(-2)) // hotel Casa Andina
    expect(screen.getByRole('heading', { name: '🏨 Casa Andina San Blas' })).toBeInTheDocument()

    expect(peticiones.filter((p) => p === 'GraphQL DetalleHotel')).toHaveLength(1)
  })
})
