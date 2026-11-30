import { setupServer } from 'msw/node'
import { handlers } from './handlers'

// Servidor MSW para Node (Jest). Usa los MISMOS handlers que el navegador,
// así las pruebas consultan las mismas respuestas REST y GraphQL que ve la aplicación.
export const server = setupServer(...handlers)
