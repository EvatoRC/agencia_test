// Flujo 4: la persona arma su viaje y lo reserva (mutation GraphQL).
describe('Flujo 4 - Armar el plan y reservar', () => {
  it('elige vuelo y hotel, ajusta pasajeros y noches, y confirma la reserva', () => {
    cy.visitar('/destinos/buenos-aires')

    // la lista parte ordenada de menor a mayor precio
    cy.get('[data-cy=lista-vuelos] [data-cy=opcion-vuelo]').first().as('vuelo')
    cy.get('@vuelo').should('contain', 'JetSMART').find('[data-cy=elegir]').click()
    cy.get('[data-cy=lista-hoteles] [data-cy=opcion-hotel]').first().as('hotel')
    cy.get('@hotel').should('contain', 'Palermo Soho Boutique').find('[data-cy=elegir]').click()

    cy.get('[data-cy=barra-plan]').should('contain', 'vuelo elegido').and('contain', 'hotel elegido')
    cy.get('[data-cy=contador-plan]').should('have.text', '2')

    cy.contains('a', 'Ver mi viaje').click()
    cy.contains('h1', 'Mi viaje a Buenos Aires').should('be.visible')
    cy.get('[data-cy=total]').should('contain', '$698.000') // 119.000 × 2 + 92.000 × 5 noches × 1 habitación

    cy.get('[data-cy=pasajeros]').select('3')
    cy.get('[data-cy=noches]').select('4')
    cy.get('[data-cy=total]').should('contain', '$1.093.000') // 119.000 × 3 + 92.000 × 4 noches × 2 habitaciones

    cy.get('[data-cy=reservar]').click()
    cy.contains('h1', '¡Reserva confirmada!').should('be.visible')
    cy.get('[data-cy=codigo-reserva]').invoke('text').should('match', /^VJ-[A-Z0-9]{6}$/)
    cy.get('[data-cy=contador-plan]').should('not.exist') // el plan quedó vacío

    cy.contains('a', 'Planificar otro viaje').click()
    cy.contains('h1', 'Destinos').should('be.visible')
  })

  it('el plan se conserva al recargar la página', () => {
    cy.visitar('/vuelos/V601')
    cy.contains('button', 'Elegir este vuelo').click()
    cy.get('[data-cy=contador-plan]').should('have.text', '1')

    cy.reload()
    cy.get('[data-cy=contador-plan]').should('have.text', '1')
    cy.get('nav').contains('Mi viaje').click()
    cy.contains('h1', 'Mi viaje a Madrid').should('be.visible')
    cy.contains('Iberia · IB 6830').should('be.visible')
  })

  it('si no hay asientos suficientes, la reserva falla y se explica el motivo', () => {
    cy.visitar('/vuelos/V203') // LATAM LA 445: 5 asientos
    cy.contains('button', 'Elegir este vuelo').click()
    cy.get('nav').contains('Mi viaje').click()

    cy.get('[data-cy=pasajeros]').select('9')
    cy.get('[data-cy=reservar]').click()

    cy.get('[data-cy=error-reserva]').should('contain', 'El vuelo LA 445 solo tiene 5 asientos disponibles')
    cy.get('[data-cy=reservar]').should('be.enabled') // puede corregir y volver a intentar
  })
})
