import { useQuery, UseQueryOptions } from '@tanstack/react-query'

export interface UseApiOptions<T> extends Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'> {
  queryKey: unknown[]
  url: string
  method?: string
  body?: unknown
  refetchInterval?: number | false
}

export function useApi<T = unknown>(options: UseApiOptions<T>) {
  const { queryKey, url, method = 'GET', body, refetchInterval, ...rest } = options
  return useQuery<T, Error>({
    queryKey,
    queryFn: async ({ signal }) => {
      const controller = new AbortController()
      const onAbort = () => controller.abort()
      signal?.addEventListener('abort', onAbort, { once: true })
      try {
        const res = await fetch(url, {
          method,
          body: body ? JSON.stringify(body) : undefined,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return (await res.json()) as T
      } finally {
        signal?.removeEventListener('abort', onAbort)
      }
    },
    refetchInterval,
    ...rest,
  })
}