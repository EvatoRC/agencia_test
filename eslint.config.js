import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'public/mockServiceWorker.js']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  // Pruebas: funciones globales de Jest (describe, test, expect, jest...)
  {
    files: ['src/__tests__/**', 'src/test/**', 'src/setupTests.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.jest } },
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  // Pruebas E2E: funciones globales de Cypress (cy, Cypress) y de Mocha (describe, it, beforeEach)
  {
    files: ['cypress/**/*.js'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.mocha, cy: 'readonly', Cypress: 'readonly', expect: 'readonly' },
    },
  },
  // Archivos de configuración que corren en Node
  {
    files: ['babel.config.cjs', 'jest.config.js', 'cypress.config.js'],
    languageOptions: { globals: globals.node },
  },
])
