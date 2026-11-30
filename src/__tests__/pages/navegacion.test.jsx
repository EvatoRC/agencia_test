import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../../test/utilidades'

describe('Navegación (React Router)', () => {
  test.each([
    ['/', 'Planifica tu próximo viaje en tres pasos'],
    ['/destinos', 'Destinos'],
    ['/mi-viaje', 'Mi viaje'],
    ['/ruta-que-no-existe', '404'],
  ])('la ruta %s muestra "%s"', (ruta, titulo) => {
    renderApp(ruta)
    expect(screen.getByRole('heading', { level: 1, name: titulo })).toBeInTheDocument()
  })

  test('el menú marca la sección activa', () => {
    renderApp('/destinos')
    expect(screen.getByRole('link', { name: 'Destinos' })).toHaveClass('active')
    expect(screen.getByRole('link', { name: 'Inicio' })).not.toHaveClass('active')
  })

  test('al cambiar de vista la página vuelve arriba', async () => {
    const usuario = userEvent.setup()
    renderApp('/')
    window.scrollTo.mockClear()
    await usuario.click(screen.getByRole('link', { name: 'Destinos' }))
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
  })

  test('recorrido completo: elegir destino, vuelo y hotel, y reservar', async () => {
    const usuario = userEvent.setup()
    renderApp('/')

    await usuario.click(screen.getByRole('link', { name: 'Explorar destinos' }))
    await usuario.click(await screen.findByRole('link', { name: /Buenos Aires/ }))
    await screen.findByRole('heading', { name: /vuelos desde santiago/i })

    const columnaVuelos = screen.getByRole('heading', { name: /vuelos desde santiago/i }).parentElement
    const columnaHoteles = screen.getByRole('heading', { name: /hoteles/i }).parentElement
    await usuario.click(within(columnaVuelos).getAllByRole('button', { name: 'Elegir' })[0]) // JetSMART, el más barato
    await usuario.click(within(columnaHoteles).getAllByRole('button', { name: 'Elegir' })[0]) // Palermo Soho

    await usuario.click(screen.getByRole('link', { name: /Mi viaje/ }))
    expect(screen.getByRole('heading', { name: 'Mi viaje a Buenos Aires' })).toBeInTheDocument()
    expect(screen.getByText('JetSMART · JA 701')).toBeInTheDocument()
    expect(screen.getByText('Palermo Soho Boutique')).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Reservar viaje' }))
    await screen.findByRole('heading', { name: '🎉 ¡Reserva confirmada!' })

    await usuario.click(screen.getByRole('link', { name: 'Planificar otro viaje' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Destinos', level: 1 })).toBeInTheDocument())
    expect(screen.queryByLabelText(/elementos en el plan/)).not.toBeInTheDocument()
  })
})
