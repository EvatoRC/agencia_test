import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import Disponibilidad from '../../components/Disponibilidad'
import Estrellas from '../../components/Estrellas'
import TarjetaDestino from '../../components/TarjetaDestino'
import MensajeError from '../../components/MensajeError'
import AvisoDatos from '../../components/AvisoDatos'
import Cargando from '../../components/Cargando'

const conRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('Disponibilidad', () => {
  test.each([
    [0, 'Sin disponibilidad'],
    [3, '¡Quedan 3 asientos!'],
    [14, '14 asientos disponibles'],
  ])('con %i asientos muestra "%s"', (cantidad, texto) => {
    render(<Disponibilidad cantidad={cantidad} unidad="asientos" />)
    expect(screen.getByText(texto)).toBeInTheDocument()
  })
})

describe('Estrellas', () => {
  test('describe la categoría para lectores de pantalla', () => {
    render(<Estrellas cantidad={3} />)
    expect(screen.getByLabelText('3 estrellas')).toBeInTheDocument()
  })
})

describe('Cargando', () => {
  test('muestra el mensaje y la cantidad de tarjetas de relleno pedidas', () => {
    const { container } = render(<Cargando mensaje="Cargando destinos..." tarjetas={3} />)
    expect(screen.getByText('Cargando destinos...')).toBeInTheDocument()
    expect(container.querySelectorAll('.esqueleto')).toHaveLength(3)
  })
})

describe('TarjetaDestino', () => {
  const destino = {
    id: 'roma',
    ciudad: 'Roma',
    pais: 'Italia',
    region: 'Europa',
    icono: '🛵',
    color: '#c08a2e',
    descripcion: 'Historia en cada esquina.',
    actividades: ['Coliseo', 'Fontana di Trevi', 'Museos Vaticanos', 'Trastevere'],
  }

  test('enlaza al detalle del destino y muestra solo 3 actividades', () => {
    conRouter(<TarjetaDestino destino={destino} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/destinos/roma')
    expect(screen.getByRole('heading', { name: 'Roma' })).toBeInTheDocument()
    expect(screen.getByText(/Italia/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByText('Trastevere')).not.toBeInTheDocument()
  })
})

describe('MensajeError', () => {
  test('error del servidor: título, detalle, código y botón Reintentar', async () => {
    const reintentar = jest.fn()
    conRouter(
      <MensajeError error={{ tipo: 'servidor', message: 'Error interno', status: 500 }} onReintentar={reintentar} />
    )
    expect(screen.getByRole('alert')).toHaveTextContent('El servicio tuvo un problema')
    expect(screen.getByText('Código 500')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /reintentar/i }))
    expect(reintentar).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: 'Ver destinos' })).toHaveAttribute('href', '/destinos')
  })

  test('404: no ofrece Reintentar porque repetir la petición no cambia nada', () => {
    conRouter(<MensajeError error={{ tipo: 'no-encontrado', message: 'No existe' }} onReintentar={jest.fn()} />)
    expect(screen.getByRole('heading')).toHaveTextContent('No encontramos lo que buscas')
    expect(screen.queryByRole('button', { name: /reintentar/i })).not.toBeInTheDocument()
  })

  test.each([
    ['formato', 'No pudimos leer la respuesta del servidor'],
    ['timeout', 'La respuesta está tardando demasiado'],
    ['red', 'Sin conexión con el servidor'],
    ['solicitud', 'La solicitud no es válida'],
    ['desconocido', 'El servicio tuvo un problema'], // tipo no previsto: mensaje genérico
  ])('tipo "%s" muestra "%s"', (tipo, titulo) => {
    conRouter(<MensajeError error={{ tipo, message: 'detalle' }} />)
    expect(screen.getByRole('heading')).toHaveTextContent(titulo)
  })
})

describe('AvisoDatos', () => {
  const hoy1520 = new Date().setHours(15, 20, 0, 0)

  test('sin fecha no muestra nada', () => {
    const { container } = render(<AvisoDatos fecha={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  test('datos al día: muestra la hora y permite actualizar', async () => {
    const actualizar = jest.fn()
    render(<AvisoDatos fecha={hoy1520} onReintentar={actualizar} />)
    expect(screen.getByRole('status')).toHaveTextContent('Actualizado hoy a las 15:20')
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar ahora' }))
    expect(actualizar).toHaveBeenCalled()
  })

  test('mientras revalida muestra "Actualizando..."', () => {
    render(<AvisoDatos fecha={hoy1520} actualizando que="los destinos" />)
    expect(screen.getByRole('status')).toHaveTextContent('Actualizando los destinos...')
  })

  test('si falló la actualización: motivo, fecha de los datos vistos y Reintentar', async () => {
    const reintentar = jest.fn()
    render(
      <AvisoDatos
        fecha={hoy1520}
        error={{ message: 'Servicio caído' }}
        origen="api"
        que="los destinos"
        onReintentar={reintentar}
      />
    )
    const aviso = screen.getByRole('status')
    expect(aviso).toHaveTextContent('No pudimos actualizar los destinos (Servicio caído)')
    expect(aviso).toHaveTextContent('la última consulta exitosa, de hoy a las 15:20')
    await userEvent.click(screen.getByRole('button', { name: /reintentar/i }))
    expect(reintentar).toHaveBeenCalled()
  })

  test('si los datos vienen del respaldo, lo dice', () => {
    render(<AvisoDatos fecha={hoy1520} error={{ message: 'x' }} origen="respaldo" />)
    expect(screen.getByRole('status')).toHaveTextContent('la última copia guardada')
  })
})
