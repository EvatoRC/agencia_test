import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // rutas relativas: el build funciona en GitHub Pages sin importar el nombre del repositorio
  base: './',
  // puerto fijo: Cypress espera la app en http://localhost:5173
  server: { port: 5173, strictPort: true },
  // el mock incluye la librería graphql (~400 kB); se sube el límite para que no avise en cada build
  build: { chunkSizeWarningLimit: 900 },
})
