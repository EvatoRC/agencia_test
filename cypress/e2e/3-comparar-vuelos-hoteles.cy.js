// Flujo 3: la persona elige un destino y compara sus vuelos y hoteles.
describe('Flujo 3 - Comparar vuelos y hoteles de un destino', () => {
  it('al abrir Cusco ve el destino (API REST) y sus vuelos y hoteles (API GraphQL)', () => {
    cy.visitar('/destinos')
    cy.contains('[data-cy=tarjeta-destino]', 'Cusco').click()

    cy.url().should('include', '#/destinos/cusco')
    cy.get('[data-cy=cabecera-destino]').should('contain', 'Cusco').and('contain', 'Perú')
    cy.contains('li', 'Machu Picchu').should('be.visible') // actividad popular

    cy.contains('Consultando vuelos y hoteles disponibles...').should('be.visible')
    cy.get('[data-cy=lista-vuelos] [data-cy=opcion-vuelo]').should('have.length', 3)
    cy.get('[data-cy=lista-hoteles] [data-cy=opcion-hotel]').should('have.length', 2)
    cy.get('[data-cy=lista-vuelos]').should('contain', 'LATAM').and('contain', 'Sin disponibilidad')
  })

  it('ordena por precio y oculta las opciones sin disponibilidad', () => {
    cy.visitar('/destinos/cusco')

    cy.get('[data-cy=lista-vuelos] [data-cy=precio]').first().should('have.text', '$198.000')
    cy.get('[data-cy=orden-precio]').select('Mayor a menor')
    cy.get('[data-cy=lista-vuelos] [data-cy=precio]').first().should('have.text', '$289.000')

    cy.get('[data-cy=solo-disponibles]').check()
    cy.get('[data-cy=lista-vuelos] [data-cy=opcion-vuelo]').should('have.length', 2)
    cy.get('[data-cy=lista-vuelos]').should('not.contain', 'Sin disponibilidad')
  })

  it('revisa el detalle de un hotel, lo elige y vuelve al destino', () => {
    cy.visitar('/destinos/cusco')

    cy.get('[data-cy=lista-hoteles] [data-cy=opcion-hotel]').first().contains('Ver detalle').click()
    cy.contains('h1', 'Casa Andina San Blas').should('be.visible')
    cy.contains('Oxígeno para la altura').should('be.visible')
    cy.contains('6 habitaciones disponibles').should('be.visible')

    cy.contains('button', 'Elegir este hotel').click()
    cy.contains('button', '✓ Hotel elegido').should('be.disabled')
    cy.get('[data-cy=contador-plan]').should('have.text', '1')

    cy.contains('button', '← Volver').click()
    cy.get('[data-cy=cabecera-destino]').should('contain', 'Cusco')
    cy.get('[data-cy=barra-plan]').should('contain', 'hotel elegido').and('contain', 'falta vuelo')
  })
})
