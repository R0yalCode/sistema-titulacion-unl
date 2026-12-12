import { MutationCache, QueryClient } from '@tanstack/react-query'

function hasNumericStatus(error: unknown): error is { status: number } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
  )
}

export const queryClient: QueryClient = new QueryClient({
  // Casi toda operación abre o cierra avisos en el servidor: tras cada una se
  // vuelven a pedir, para que la campana refleje lo que se acaba de atender.
  mutationCache: new MutationCache({
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notificaciones'] })
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => hasNumericStatus(error) && error.status >= 500 && failureCount < 2,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: 0 },
  },
})
