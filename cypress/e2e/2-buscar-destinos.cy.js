// Flujo 2: la persona busca un destino escribiendo o filtrando por región.
describe('Flujo 2 - Búsqueda de destinos', () => {
  beforeEach(() => {
    cy.visitar('/destinos')
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 9)
  })

  it('busca por país (sin tilde) y por actividad popular', () => {
    cy.get('[data-cy=buscador]').type('peru')
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 1).and('contain', 'Cusco')

    cy.get('[data-cy=buscador]').clear().type('coliseo')
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 1).and('contain', 'Roma')
  })

  it('filtra por región y avisa cuando no hay resultados', () => {
    cy.contains('[data-cy=filtro-region]', 'Europa').click()
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 2)
    cy.get('[data-cy=tarjeta-destino]').eq(0).should('contain', 'Madrid')
    cy.get('[data-cy=tarjeta-destino]').eq(1).should('contain', 'Roma')

    cy.get('[data-cy=buscador]').type('xyz')
    cy.contains('No encontramos destinos que coincidan con tu búsqueda.').should('be.visible')

    cy.contains('[data-cy=filtro-region]', 'Todas').click()
    cy.get('[data-cy=buscador]').clear()
    cy.get('[data-cy=tarjeta-destino]').should('have.length', 9)
  })
})
