import { http, HttpResponse, delay } from 'msw'
import { waitFor } from '@testing-library/react'
import { server } from '../../mocks/server'
import { leerEstado, revalidar, suscribir, urls, usarUrl } from '../../services/api'
import { registrarPeticiones } from '../../test/utilidades'

// Espera a que termine la petición de una URL y devuelve su estado final
async function esperarRespuesta(url) {
  await waitFor(() => expect(leerEstado(url).pidiendo).toBe(false))
  return leerEstado(url)
}

const destinoGuardado = { id: 'cusco', ciudad: 'Cusco', pais: 'Perú', actividades: [] }

describe('services/api (cliente REST con caché)', () => {
  test('una URL que nunca se pidió parte vacía', () => {
    expect(leerEstado('/api/nada')).toEqual({ datos: null, fecha: null, error: null, pidiendo: false, origen: null })
  })

  test('obtiene los destinos desde el mock REST y guarda la fecha', async () => {
    revalidar(urls.destinos())
    expect(leerEstado(urls.destinos()).pidiendo).toBe(true)

    const estado = await esperarRespuesta(urls.destinos())
    expect(estado.datos).toHaveLength(9)
    expect(estado.datos[0]).toMatchObject({ ciudad: 'Cusco', pais: 'Perú' })
    expect(estado.origen).toBe('api')
    expect(typeof estado.fecha).toBe('number')
    expect(estado.error).toBeNull()
  })

  test('guarda la respuesta como respaldo en localStorage', async () => {
    revalidar(urls.destinos(), { respaldo: 'respaldoPrueba' })
    await esperarRespuesta(urls.destinos())
    const guardado = JSON.parse(localStorage.getItem('respaldoPrueba'))
    expect(guardado.datos).toHaveLength(9)
    expect(typeof guardado.fecha).toBe('number')
  })

  test('si la misma URL ya se está pidiendo, no hace otra petición', async () => {
    const peticiones = registrarPeticiones()
    revalidar(urls.destinos())
    revalidar(urls.destinos())
    revalidar(urls.destinos())
    await esperarRespuesta(urls.destinos())
    expect(peticiones).toEqual(['REST /api/destinos'])
  })

  test('avisa a los suscriptores en cada cambio y deja de avisar al desuscribirse', async () => {
    const oyente = jest.fn()
    const desuscribir = suscribir(oyente)
    revalidar(urls.destino('roma'))
    await esperarRespuesta(urls.destino('roma'))
    expect(oyente).toHaveBeenCalledTimes(2) // empieza la petición + llega la respuesta

    desuscribir()
    revalidar(urls.destino('madrid'))
    await esperarRespuesta(urls.destino('madrid'))
    expect(oyente).toHaveBeenCalledTimes(2)
  })

  describe('clasificación de errores', () => {
    test('404: tipo "no-encontrado" y se descartan los datos de esa URL', async () => {
      const estado = (revalidar(urls.destino('atlantida')), await esperarRespuesta(urls.destino('atlantida')))
      expect(estado.error).toMatchObject({ tipo: 'no-encontrado', status: 404 })
      expect(estado.error.message).toBe('El destino "atlantida" no existe')
      expect(estado.datos).toBeNull()
    })

    test('500: tipo "servidor" con el mensaje que envía el backend', async () => {
      revalidar(urls.destinos('500'))
      const { error } = await esperarRespuesta(urls.destinos('500'))
      expect(error).toMatchObject({ tipo: 'servidor', status: 500, message: 'Error interno del servidor' })
    })

    test('respuesta 200 con cuerpo que no es JSON: tipo "formato", no un problema de conexión', async () => {
      revalidar(urls.destinos('json'))
      const { error } = await esperarRespuesta(urls.destinos('json'))
      expect(error.tipo).toBe('formato')
      expect(error.status).toBe(200)
      expect(error.message).toMatch(/formato que no se pudo leer/)
    })

    test('sin conexión: tipo "red"', async () => {
      server.use(http.get('/api/destinos', () => HttpResponse.error()))
      revalidar(urls.destinos())
      const { error } = await esperarRespuesta(urls.destinos())
      expect(error).toMatchObject({ tipo: 'red', message: 'No se pudo conectar con el servidor' })
    })

    test('400: tipo "solicitud"', async () => {
      server.use(http.get('/api/destinos', () => HttpResponse.json({ mensaje: 'Parámetro inválido' }, { status: 400 })))
      revalidar(urls.destinos())
      const { error } = await esperarRespuesta(urls.destinos())
      expect(error).toMatchObject({ tipo: 'solicitud', status: 400, message: 'Parámetro inválido' })
    })

    test('error sin cuerpo JSON: usa un mensaje genérico con el código', async () => {
      server.use(http.get('/api/destinos', () => new HttpResponse('caído', { status: 502 })))
      revalidar(urls.destinos())
      const { error } = await esperarRespuesta(urls.destinos())
      expect(error.tipo).toBe('servidor')
      expect(error.message).toMatch(/502|Bad Gateway/)
    })

    test('si el servidor no responde en 8 segundos: tipo "timeout"', async () => {
      jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] })
      server.use(
        http.get('/api/destinos', async () => {
          await delay('infinite')
        })
      )
      revalidar(urls.destinos())
      await jest.advanceTimersByTimeAsync(8000)
      jest.useRealTimers()

      const { error } = await esperarRespuesta(urls.destinos())
      expect(error).toMatchObject({ tipo: 'timeout', message: 'El servidor tardó demasiado en responder' })
    })
  })

  describe('datos que se conservan cuando una petición falla', () => {
    test('si ya había datos, se mantienen con su fecha original', async () => {
      revalidar(urls.destinos())
      const primera = await esperarRespuesta(urls.destinos())

      server.use(http.get('/api/destinos', () => HttpResponse.json({ mensaje: 'Caído' }, { status: 503 })))
      revalidar(urls.destinos())
      const segunda = await esperarRespuesta(urls.destinos())

      expect(segunda.datos).toBe(primera.datos)
      expect(segunda.fecha).toBe(primera.fecha)
      expect(segunda.error.tipo).toBe('servidor')
    })

    test('si no había nada en memoria, se usa el respaldo de localStorage con su fecha', async () => {
      const fechaRespaldo = new Date(2026, 10, 18, 13, 56).getTime()
      localStorage.setItem('respaldoPrueba', JSON.stringify({ datos: [destinoGuardado], fecha: fechaRespaldo }))

      // una vista está mostrando la URL (si no, la limpieza descartaría un respaldo tan antiguo)
      const dejarDeUsar = usarUrl(urls.destinos('500'))
      revalidar(urls.destinos('500'), { respaldo: 'respaldoPrueba' })
      const estado = await esperarRespuesta(urls.destinos('500'))
      dejarDeUsar()

      expect(estado.datos).toEqual([destinoGuardado])
      expect(estado.fecha).toBe(fechaRespaldo)
      expect(estado.origen).toBe('respaldo')
      expect(estado.error.tipo).toBe('servidor')
    })

    test('un respaldo dañado en localStorage se ignora', async () => {
      localStorage.setItem('respaldoPrueba', '{no es json')
      revalidar(urls.destinos('500'), { respaldo: 'respaldoPrueba' })
      const estado = await esperarRespuesta(urls.destinos('500'))
      expect(estado.datos).toBeNull()
      expect(estado.error.tipo).toBe('servidor')
    })
  })

  describe('descarte de entradas (expulsión)', () => {
    afterEach(() => jest.restoreAllMocks())

    test('descarta las URLs sin uso con más de 30 minutos, pero no las que una vista está mostrando', async () => {
      const ahora = Date.now()
      const reloj = jest.spyOn(Date, 'now').mockReturnValue(ahora)

      revalidar(urls.destino('roma'))
      revalidar(urls.destino('madrid'))
      await esperarRespuesta(urls.destino('roma'))
      await esperarRespuesta(urls.destino('madrid'))
      const dejarDeUsar = usarUrl(urls.destino('madrid')) // Madrid está en pantalla

      reloj.mockReturnValue(ahora + 31 * 60 * 1000) // pasan 31 minutos
      revalidar(urls.destino('tokio')) // cualquier petición dispara la limpieza
      await esperarRespuesta(urls.destino('tokio'))

      expect(leerEstado(urls.destino('roma')).datos).toBeNull() // descartado
      expect(leerEstado(urls.destino('madrid')).datos).not.toBeNull() // se conserva: está en uso
      dejarDeUsar()
    })

    test('si hay más de 30 entradas, descarta primero las más antiguas', async () => {
      let ahora = Date.now()
      jest.spyOn(Date, 'now').mockImplementation(() => ahora)

      for (let i = 1; i <= 31; i++) {
        const url = `/api/destinos?pagina=${i}`
        ahora += 1000 // cada una un segundo más nueva que la anterior
        revalidar(url)
        await esperarRespuesta(url)
      }

      expect(leerEstado('/api/destinos?pagina=1').datos).toBeNull() // la más antigua
      expect(leerEstado('/api/destinos?pagina=2').datos).not.toBeNull()
      expect(leerEstado('/api/destinos?pagina=31').datos).not.toBeNull()
    })
  })
})
