import { useEffect, useState } from 'react'
import type { ApiError } from '../types/films'

export class CatalogueError extends Error {
  status: number
  retryAfter: number
  code?: string
  constructor(response: Response, error?: ApiError) {
    super(error?.message)
    this.status = response.status
    this.code = error?.code
    this.retryAfter = Math.max(0, Number(response.headers.get('Retry-After')) || 0) * 1000
  }
}
export async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/' + path, { signal })
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new CatalogueError(response)
  const body = await response.json()
  if (!response.ok) throw new CatalogueError(response, body as ApiError)
  return body
}

export function useRequest<T>(path: string | null) {
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState<{
    path: string
    attempt: number
    data?: T
    error?: string
  }>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const { signal } = controller
    // Defer until the current commit settles so StrictMode cleanup can cancel the first mount.
    queueMicrotask(() => {
      if (signal.aborted) return
      get<T>(path, signal)
        .then((data) => {
          if (!signal.aborted) setResult({ path, attempt, data })
        })
        .catch((error) => {
          if (!signal.aborted)
            setResult({
              path,
              attempt,
              error:
                error instanceof TypeError || !error.message
                  ? 'The archive is unavailable. Check the catalogue server.'
                  : error.message,
            })
        })
    })
    return () => controller.abort()
  }, [path, attempt])
  const current = result?.path === path && result?.attempt === attempt ? result : null
  return { data: current?.data, error: current?.error, retry: () => retry((n) => n + 1) }
}

export function filters(params: URLSearchParams) {
  const search = params.get('view') === 'search'
  const keys = search ? ['query', 'year', 'page'] : ['language', 'genre', 'year', 'sort', 'page']
  const api = new URLSearchParams()
  for (const key of keys) {
    const value = params.get(key)?.trim()
    if (value) api.set(key, value)
  }
  return api
}
