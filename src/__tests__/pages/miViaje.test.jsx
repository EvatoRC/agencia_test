import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vuelos, hoteles } from '../../mocks/data'
import { guardarPlan, renderApp } from '../../test/utilidades'

const cusco = { id: 'cusco', ciudad: 'Cusco', pais: 'Perú' }
const vueloV101 = vuelos.find((v) => v.id === 'V101') // LATAM, $289.000, 14 asientos
const hotelH101 = hoteles.find((h) => h.id === 'H101') // $68.000 la noche, 6 habitaciones
const total = () => screen.getByText('Total estimado').querySelector('.precio').textContent

describe('Mi viaje', () => {
  test('sin nada elegido invita a explorar destinos', () => {
    renderApp('/mi-viaje')
    expect(screen.getByText('Todavía no eliges un vuelo ni un hotel.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explorar destinos' })).toHaveAttribute('href', '/destinos')
  })

  test('calcula el total y lo recalcula al cambiar pasajeros y noches', async () => {
    const usuario = userEvent.setup()
    guardarPlan({ destino: cusco, vuelo: vueloV101, hotel: hotelH101, pasajeros: 2, noches: 5 })
    renderApp('/mi-viaje')

    expect(screen.getByRole('heading', { name: 'Mi viaje a Cusco' })).toBeInTheDocument()
    // 289.000 × 2 + 68.000 × 5 noches × 1 habitación = 918.000
    expect(total()).toBe('$918.000')

    await usuario.selectOptions(screen.getByLabelText('Pasajeros'), '3')
    await usuario.selectOptions(screen.getByLabelText('Noches'), '4')
    // 289.000 × 3 + 68.000 × 4 noches × 2 habitaciones = 1.411.000
    expect(total()).toBe('$1.411.000')
    expect(screen.getByText('Habitaciones dobles: 2')).toBeInTheDocument()
  })

  test('pasajeros va de 1 a 9; noches solo aparece si hay hotel', () => {
    guardarPlan({ destino: cusco, vuelo: vueloV101, pasajeros: 2 })
    renderApp('/mi-viaje')
    const opciones = Array.from(screen.getByLabelText('Pasajeros').options).map((o) => o.value)
    expect(opciones).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
    expect(screen.queryByLabelText('Noches')).not.toBeInTheDocument()
  })

  test('quitar el vuelo y luego vaciar el plan', async () => {
    const usuario = userEvent.setup()
    guardarPlan({ destino: cusco, vuelo: vueloV101, hotel: hotelH101 })
    renderApp('/mi-viaje')

    await usuario.click(screen.getByRole('button', { name: 'Quitar vuelo' }))
    expect(screen.getByText(/Sin vuelo\./)).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Vaciar plan' }))
    expect(screen.getByText('Todavía no eliges un vuelo ni un hotel.')).toBeInTheDocument()
  })

  test('reservar envía la mutation y muestra el código de la reserva', async () => {
    const usuario = userEvent.setup()
    guardarPlan({ destino: cusco, vuelo: vueloV101, hotel: hotelH101, pasajeros: 2, noches: 5 })
    renderApp('/mi-viaje')

    await usuario.click(screen.getByRole('button', { name: 'Reservar viaje' }))
    expect(screen.getByRole('button', { name: 'Reservando...' })).toBeDisabled()

    expect(await screen.findByRole('heading', { name: '🎉 ¡Reserva confirmada!' })).toBeInTheDocument()
    expect(screen.getByText(/^VJ-[A-Z0-9]{6}$/)).toBeInTheDocument()
    expect(screen.getByText(/2 pasajeros · 5 noches · Total \$918\.000/)).toBeInTheDocument()
    // el servidor descontó la disponibilidad
    expect(vuelos.find((v) => v.id === 'V101').asientos).toBe(12)
    // el plan quedó vacío
    expect(JSON.parse(localStorage.getItem('planViaje')).destino).toBeNull()
  })

  test('si no hay cupos suficientes, la mutation falla y se explica el motivo', async () => {
    const usuario = userEvent.setup()
    const vueloV203 = vuelos.find((v) => v.id === 'V203') // LATAM LA 445, 5 asientos
    guardarPlan({ destino: { id: 'buenos-aires', ciudad: 'Buenos Aires', pais: 'Argentina' }, vuelo: vueloV203, pasajeros: 9 })
    renderApp('/mi-viaje')

    await usuario.click(screen.getByRole('button', { name: 'Reservar viaje' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo reservar: El vuelo LA 445 solo tiene 5 asientos disponibles'
    )
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reservar viaje' })).toBeEnabled())
  })
})
