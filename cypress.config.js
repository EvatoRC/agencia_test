import { defineConfig } from 'cypress'

// Configuración de Cypress (pruebas E2E).
// Las pruebas se ejecutan contra el servidor de desarrollo de Vite (npm run dev),
// donde MSW responde las APIs REST y GraphQL igual que en el uso normal de la app.
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173', // así cy.visit('/#/destinos') no repite el dominio
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    viewportWidth: 1280,
    viewportHeight: 800,
    video: false,
    screenshotOnRunFailure: true, // si una prueba falla, guarda una captura en cypress/screenshots
  },
})
