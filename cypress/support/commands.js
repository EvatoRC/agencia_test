// Comandos propios de Cypress

// Abre una ruta de la aplicación y espera a que esté lista.
// La app usa HashRouter, por eso la ruta va después de "#": cy.visitar('/destinos') abre /#/destinos.
// El logo solo aparece cuando MSW ya está activo y React montó la página.
Cypress.Commands.add('visitar', (ruta = '/') => {
  cy.visit(`/#${ruta}`)
  cy.get('[data-cy=logo]').should('be.visible')
})

// Acceso al mock de MSW que la app deja en window.msw (solo en desarrollo).
// Permite cambiar una respuesta del backend en medio de una prueba, por ejemplo para simular una caída.
Cypress.Commands.add('mock', () => cy.window().its('msw'))
