// Babel solo lo usa Jest (Vite compila por su cuenta).
// Convierte JSX y módulos ES a algo que Jest pueda ejecutar en Node.

// "import.meta" solo existe en módulos ES servidos por Vite (ej: import.meta.env, import.meta.hot).
// react-router lo usa internamente; en Jest se reemplaza por un objeto vacío para que el código cargue.
function reemplazarImportMeta() {
  return {
    visitor: {
      MetaProperty(path) {
        if (path.node.meta.name === 'import' && path.node.property.name === 'meta') {
          path.replaceWithSourceString('({ env: {} })')
        }
      },
    },
  }
}

module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  plugins: [reemplazarImportMeta],
}
