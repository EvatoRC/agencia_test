// Configuración de Jest
export default {
  // jsdom simula el navegador (document, window, localStorage).
  // La versión "fixed" mantiene fetch, Request y Response nativos de Node, que MSW necesita.
  testEnvironment: 'jest-fixed-jsdom',

  // Se ejecuta antes de cada archivo de pruebas: jest-dom, servidor MSW y limpieza entre tests
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.js'],

  // Los .css no se prueban: se reemplazan por un objeto vacío
  moduleNameMapper: {
    '\\.css$': '<rootDir>/src/test/estiloVacio.js',
  },

  // Babel transforma también los .mjs (algunas dependencias solo vienen en ese formato)
  transform: {
    '\\.(js|jsx|mjs)$': 'babel-jest',
  },

  // Paquetes que solo se publican como módulos ES (react-router y dependencias de MSW):
  // se pasan por Babel; el resto de node_modules se usa tal cual
  transformIgnorePatterns: ['/node_modules/(?!(react-router|rettime|until-async|@open-draft/deferred-promise|@remix-run/route-pattern|cookie-es)/)'],

  testMatch: ['<rootDir>/src/**/*.test.{js,jsx}'],

  // Cobertura: todo el código del frontend, excepto el punto de entrada y el backend simulado
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    '!src/main.jsx', // solo arranca MSW en el navegador y monta React
    '!src/mocks/**', // backend simulado (se usa en las pruebas, pero no es código del frontend)
    '!src/test/**', // utilidades de las pruebas
    '!src/setupTests.js',
  ],
  coverageReporters: ['text', 'html'],

  // Si la cobertura baja del 50% en alguno de estos aspectos, "npm test -- --coverage" falla
  coverageThreshold: {
    global: { statements: 50, functions: 50, lines: 50 },
  },
}
