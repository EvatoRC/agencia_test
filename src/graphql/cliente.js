import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client'

// Crea un cliente Apollo: todas las consultas GraphQL van por POST a /graphql (lo responde el mock de MSW).
// InMemoryCache guarda los resultados por id (ej: Vuelo:V101), así una misma consulta no se repite
// al volver a una vista, y si una mutation devuelve un vuelo actualizado, todas las vistas se refrescan solas.
// Es una función para que cada prueba pueda usar un cliente nuevo, con la caché vacía.
export function crearClienteApollo() {
  return new ApolloClient({
    link: new HttpLink({
      uri: '/graphql',
      // usa el fetch global vigente al momento de cada consulta (en las pruebas lo intercepta MSW)
      fetch: (...args) => fetch(...args),
    }),
    cache: new InMemoryCache(),
  })
}

// Cliente que usa la aplicación
export const clienteApollo = crearClienteApollo()
