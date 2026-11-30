import { act, renderHook } from '@testing-library/react'
import PlanViajeProvider from '../../context/PlanViajeProvider'
import { usePlanViaje } from '../../hooks/usePlanViaje'

const cusco = { id: 'cusco', ciudad: 'Cusco', pais: 'Perú' }
const madrid = { id: 'madrid', ciudad: 'Madrid', pais: 'España' }
const vueloCusco = { id: 'V101', precio: 289000 }
const hotelCusco = { id: 'H101', precioNoche: 68000 }

const usarPlan = () => renderHook(() => usePlanViaje(), { wrapper: PlanViajeProvider })

describe('context/PlanViajeProvider (estado del plan de viaje)', () => {
  test('parte vacío, con 5 noches y 2 pasajeros', () => {
    const { result } = usarPlan()
    expect(result.current.plan).toEqual({ destino: null, vuelo: null, hotel: null, noches: 5, pasajeros: 2 })
  })

  test('elegir vuelo y hotel del mismo destino los mantiene juntos', () => {
    const { result } = usarPlan()
    act(() => result.current.elegirVuelo(cusco, vueloCusco))
    act(() => result.current.elegirHotel(cusco, hotelCusco))
    expect(result.current.plan).toMatchObject({ destino: cusco, vuelo: vueloCusco, hotel: hotelCusco })
  })

  test('elegir algo de otro destino reinicia el plan para ese destino', () => {
    const { result } = usarPlan()
    act(() => result.current.elegirVuelo(cusco, vueloCusco))
    act(() => result.current.elegirHotel(cusco, hotelCusco))
    act(() => result.current.elegirHotel(madrid, { id: 'H601' }))
    expect(result.current.plan).toMatchObject({ destino: madrid, vuelo: null, hotel: { id: 'H601' } })
  })

  test('quitar el último elemento también quita el destino', () => {
    const { result } = usarPlan()
    act(() => result.current.elegirVuelo(cusco, vueloCusco))
    act(() => result.current.elegirHotel(cusco, hotelCusco))

    act(() => result.current.quitar('vuelo'))
    expect(result.current.plan.destino).toEqual(cusco) // todavía queda el hotel

    act(() => result.current.quitar('hotel'))
    expect(result.current.plan.destino).toBeNull()
  })

  test('cambia noches y pasajeros, y limpiar vuelve al plan vacío', () => {
    const { result } = usarPlan()
    act(() => result.current.elegirVuelo(cusco, vueloCusco))
    act(() => result.current.cambiarNoches(7))
    act(() => result.current.cambiarPasajeros(4))
    expect(result.current.plan).toMatchObject({ noches: 7, pasajeros: 4 })

    act(() => result.current.limpiar())
    expect(result.current.plan).toEqual({ destino: null, vuelo: null, hotel: null, noches: 5, pasajeros: 2 })
  })

  test('guarda el plan en localStorage y lo recupera al volver a abrir la app', () => {
    const primera = usarPlan()
    act(() => primera.result.current.elegirVuelo(cusco, vueloCusco))
    expect(JSON.parse(localStorage.getItem('planViaje')).vuelo).toEqual(vueloCusco)
    primera.unmount()

    const segunda = usarPlan()
    expect(segunda.result.current.plan.vuelo).toEqual(vueloCusco)
  })

  test('si lo guardado está dañado, parte con el plan vacío', () => {
    localStorage.setItem('planViaje', '{dañado')
    const { result } = usarPlan()
    expect(result.current.plan.destino).toBeNull()
  })

  test('usar el hook fuera del proveedor lanza un error claro', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {}) // React registra el error en consola
    expect(() => renderHook(() => usePlanViaje())).toThrow('usePlanViaje debe usarse dentro de <PlanViajeProvider>')
    console.error.mockRestore()
  })
})
