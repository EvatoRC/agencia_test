// Flujo 5: qué ve la persona cuando el backend falla, y cómo puede continuar.
describe('Flujo 5 - Manejo de errores del servicio', () => {
  it('si el servicio de destinos se cae, muestra el error y Reintentar recupera la lista', () => {
    cy.visitar('/mi-viaje') // vista que no consulta destinos

    // se simula la caída del servicio REST cambiando la respuesta del mock
    cy.mock().then(({ worker, http, HttpResponse }) => {
      worker.use(
        http.get('/api/destinos', () =>
          HttpResponse.json({ mensaje: 'Servicio de destinos caído' }, { status: 503 })
        )
      )
    })
    cy.get('nav').contains('Destinos').click()
    cy.get('[data-cy=mensaje-error]')
      .should('contain', 'El servicio tuvo un problema')
      .and('contain', 'Servicio de destinos caído')

    // el servicio vuelve y la persona reintenta
    cy.mock().then(({ worker }) => worker.resetHandlers())
    cy.get('[data-cy=reintentar]').click()
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 9)
    cy.get('[data-cy=mensaje-error]').should('not.exist')
  })

  it('Isla de Pascua: el destino carga, pero la consulta GraphQL falla y se puede reintentar', () => {
    cy.visitar('/destinos/isla-de-pascua')

    cy.get('[data-cy=cabecera-destino]').should('contain', 'Isla de Pascua')
    cy.get('[data-cy=mensaje-error]').should('contain', 'Isla de Pascua no está respondiendo')

    cy.get('[data-cy=reintentar]').click()
    cy.contains('Consultando vuelos y hoteles disponibles...').should('be.visible') // vuelve a consultar
    cy.get('[data-cy=mensaje-error]').should('be.visible')
  })

  it('un destino que no existe muestra 404 sin Reintentar y ofrece volver a los destinos', () => {
    cy.visitar('/destinos/atlantida')

    cy.get('[data-cy=mensaje-error]').should('contain', 'No encontramos lo que buscas')
    cy.get('[data-cy=reintentar]').should('not.exist')
    cy.contains('a', 'Ver destinos').click()
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 9)
  })

  it('una respuesta ilegible se informa como problema de formato, no de conexión', () => {
    cy.visitar('/destinos?simular=json')

    cy.get('[data-cy=mensaje-error]')
      .should('contain', 'No pudimos leer la respuesta del servidor')
      .and('contain', 'La conexión funciona')
  })
})
