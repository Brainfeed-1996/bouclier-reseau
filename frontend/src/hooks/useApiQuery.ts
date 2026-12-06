import { useQuery, UseQueryOptions } from '@tanstack/react-query'

export interface UseApiQueryOptions<T> extends Omit<UseQueryOptions<T, Error>, 'queryKey' | 'queryFn'> {
  queryKey: unknown[]
  url: string
  method?: string
  body?: unknown
  critical?: boolean
}

export function useApiQuery<T = unknown>(options: UseApiQueryOptions<T>) {
  const { queryKey, url, method = 'GET', body, critical = false, ...rest } = options
  return useQuery<T, Error>({
    queryKey,
    queryFn: async ({ signal }) => {
      const res = await fetch(url, {
        method,
        body: body ? JSON.stringify(body) : undefined,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        signal,
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return (await res.json()) as T
    },
    staleTime: 30000,
    refetchInterval: critical ? 5000 : false,
    retry: 2,
    ...rest,
  })
}