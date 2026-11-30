import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import TarjetaVuelo from '../../components/TarjetaVuelo'
import TarjetaHotel from '../../components/TarjetaHotel'

const vuelo = {
  id: 'V601',
  aerolinea: 'Iberia',
  numero: 'IB 6830',
  salida: '2027-01-10T12:45',
  llegada: '2027-01-11T06:30',
  escalas: 0,
  precio: 965000,
  asientosDisponibles: 19,
  disponible: true,
}

const hotel = {
  id: 'H101',
  nombre: 'Casa Andina San Blas',
  estrellas: 3,
  barrio: 'San Blas',
  precioNoche: 68000,
  habitacionesDisponibles: 2,
  disponible: true,
}

const conRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('TarjetaVuelo', () => {
  test('muestra aerolínea, horario con día de llegada, precio y disponibilidad', () => {
    conRouter(<TarjetaVuelo vuelo={vuelo} onElegir={jest.fn()} />)
    expect(screen.getByText('Iberia')).toBeInTheDocument()
    expect(screen.getByText(/\(\+1 día\)/)).toBeInTheDocument()
    expect(screen.getByText('Directo', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('$965.000')).toBeInTheDocument()
    expect(screen.getByText('19 asientos disponibles')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/vuelos/V601')
  })

  test('al pulsar Elegir entrega el vuelo', async () => {
    const elegir = jest.fn()
    conRouter(<TarjetaVuelo vuelo={vuelo} onElegir={elegir} />)
    await userEvent.click(screen.getByRole('button', { name: 'Elegir' }))
    expect(elegir).toHaveBeenCalledWith(vuelo)
  })

  test('sin asientos no se puede elegir', () => {
    conRouter(<TarjetaVuelo vuelo={{ ...vuelo, asientosDisponibles: 0, disponible: false }} onElegir={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Elegir' })).toBeDisabled()
    expect(screen.getByText('Sin disponibilidad')).toBeInTheDocument()
  })

  test('si ya está elegido lo indica y no se puede volver a elegir', () => {
    conRouter(<TarjetaVuelo vuelo={vuelo} seleccionado onElegir={jest.fn()} />)
    expect(screen.getByRole('button', { name: '✓ Elegido' })).toBeDisabled()
    expect(screen.getByRole('article')).toHaveClass('opcion-elegida')
  })
})

describe('TarjetaHotel', () => {
  test('muestra nombre, estrellas, barrio, precio por noche y pocos cupos', () => {
    conRouter(<TarjetaHotel hotel={hotel} onElegir={jest.fn()} />)
    expect(screen.getByText('Casa Andina San Blas')).toBeInTheDocument()
    expect(screen.getByLabelText('3 estrellas')).toBeInTheDocument()
    expect(screen.getByText('📍 San Blas')).toBeInTheDocument()
    expect(screen.getByText('$68.000')).toBeInTheDocument()
    expect(screen.getByText('¡Quedan 2 habitaciones!')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver detalle' })).toHaveAttribute('href', '/hoteles/H101')
  })

  test('al pulsar Elegir entrega el hotel; sin habitaciones queda deshabilitado', async () => {
    const elegir = jest.fn()
    const { rerender } = conRouter(<TarjetaHotel hotel={hotel} onElegir={elegir} />)
    await userEvent.click(screen.getByRole('button', { name: 'Elegir' }))
    expect(elegir).toHaveBeenCalledWith(hotel)

    rerender(
      <MemoryRouter>
        <TarjetaHotel hotel={{ ...hotel, habitacionesDisponibles: 0, disponible: false }} onElegir={elegir} />
      </MemoryRouter>
    )
    expect(screen.getByRole('button', { name: 'Elegir' })).toBeDisabled()
  })
})
