// Flujo 1: una persona entra al sitio y se mueve por las secciones con el menú.
describe('Flujo 1 - Navegación por el sitio', () => {
  it('la portada muestra el inicio y 3 destinos destacados que llegan desde la API REST', () => {
    cy.visitar('/')

    cy.contains('h1', 'Planifica tu próximo viaje en tres pasos').should('be.visible')
    cy.contains('Cargando destinos...').should('be.visible') // indicador mientras responde el mock
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 3)
    cy.contains('Cargando destinos...').should('not.exist')
    cy.contains('Actualizado hoy a las').should('be.visible')
    cy.title().should('eq', 'Inicio | Rumbo Viajes')
  })

  it('el menú lleva a Destinos y a Mi viaje, y el logo vuelve al inicio', () => {
    cy.visitar('/')

    cy.get('nav').contains('Destinos').click()
    cy.url().should('include', '#/destinos')
    cy.contains('h1', 'Destinos').should('be.visible')
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 9)
    cy.get('nav').contains('Destinos').should('have.class', 'active')

    cy.get('nav').contains('Mi viaje').click()
    cy.contains('Todavía no eliges un vuelo ni un hotel.').should('be.visible')

    cy.get('[data-cy=logo]').click()
    cy.contains('h1', 'Planifica tu próximo viaje en tres pasos').should('be.visible')
  })

  it('una dirección que no existe muestra la página 404 con un camino de vuelta', () => {
    cy.visitar('/ruta-que-no-existe')

    cy.contains('h1', '404').should('be.visible')
    cy.contains('a', 'Volver al inicio').click()
    cy.contains('h1', 'Planifica tu próximo viaje en tres pasos').should('be.visible')
  })
})
