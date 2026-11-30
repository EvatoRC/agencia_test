import {
  calcularTotal,
  diasExtra,
  formatoFecha,
  formatoHora,
  formatoMomento,
  formatoPrecio,
  habitacionesPara,
  textoEscalas,
} from '../../utils/formato'

// Funciones puras: misma entrada, misma salida. Solo Jest, sin renderizar nada.
describe('utils/formato', () => {
  test('formatoPrecio muestra pesos chilenos con separador de miles', () => {
    expect(formatoPrecio(289000)).toBe('$289.000')
    expect(formatoPrecio(0)).toBe('$0')
  })

  test('formatoFecha no se corre al día anterior cuando la fecha no trae hora', () => {
    // "2026-12-01" sin hora se interpretaría como medianoche UTC (30 de noviembre en Chile)
    expect(formatoFecha('2026-12-01')).toMatch(/\b1\b.*dic/i)
    expect(formatoFecha('2026-12-12T07:30')).toMatch(/12.*dic.*2026/i)
  })

  test('formatoHora toma la hora local que viene en el texto', () => {
    expect(formatoHora('2026-12-12T07:30')).toBe('07:30')
  })

  test('textoEscalas usa singular, plural y "Directo"', () => {
    expect(textoEscalas(0)).toBe('Directo')
    expect(textoEscalas(1)).toBe('1 escala')
    expect(textoEscalas(2)).toBe('2 escalas')
  })

  test('diasExtra indica cuando el vuelo llega otro día', () => {
    expect(diasExtra('2026-12-12T07:30', '2026-12-12T11:05')).toBe('')
    expect(diasExtra('2027-01-10T12:45', '2027-01-11T06:30')).toBe(' (+1 día)')
    expect(diasExtra('2027-03-02T01:15', '2027-03-04T06:50')).toBe(' (+2 días)')
  })

  test('habitacionesPara considera 2 personas por habitación', () => {
    expect(habitacionesPara(1)).toBe(1)
    expect(habitacionesPara(2)).toBe(1)
    expect(habitacionesPara(3)).toBe(2)
  })

  describe('calcularTotal', () => {
    const vuelo = { precio: 100000 }
    const hotel = { precioNoche: 50000 }

    test('suma vuelo por pasajero y hotel por noche y habitación', () => {
      const plan = { vuelo, hotel, pasajeros: 3, noches: 4 }
      // vuelo: 100.000 × 3 = 300.000 · hotel: 50.000 × 4 noches × 2 habitaciones = 400.000
      expect(calcularTotal(plan)).toEqual({ vuelo: 300000, hotel: 400000, total: 700000 })
    })

    test('lo que no se eligió cuenta como 0', () => {
      expect(calcularTotal({ vuelo: null, hotel, pasajeros: 2, noches: 2 })).toEqual({
        vuelo: 0,
        hotel: 100000,
        total: 100000,
      })
      expect(calcularTotal({ vuelo, hotel: null, pasajeros: 1, noches: 2 }).total).toBe(100000)
    })
  })

  describe('formatoMomento', () => {
    test('si es de hoy dice "hoy a las" con hora de 24 h', () => {
      const hoy = new Date()
      hoy.setHours(15, 20, 0, 0)
      expect(formatoMomento(hoy.getTime())).toBe('hoy a las 15:20')
    })

    test('si es de otro día muestra el día y el mes', () => {
      expect(formatoMomento(new Date(2026, 10, 18, 13, 56).getTime())).toMatch(/18 nov.*13:56/)
    })
  })
})
