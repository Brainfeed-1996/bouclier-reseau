/**
 * Central Axios instance with base URL, interceptors, and error normalisation.
 */
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
} from 'axios'
import { API_BASE_URL } from './constants'

/** A normalised error shape surfaced to the UI. */
export interface NormalizedError {
  message: string
  status?: number
  code?: string
  details?: unknown
}

/** Wrap an unknown thrown value into a {@link NormalizedError}. */
export function normalizeError(error: unknown): NormalizedError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ detail?: string; message?: string }>
    const status = axiosError.response?.status
    const detail =
      axiosError.response?.data?.detail ??
      axiosError.response?.data?.message ??
      axiosError.message
    return {
      message: detail || 'Unexpected network error',
      status,
      code: axiosError.code,
      details: axiosError.response?.data,
    }
  }
  if (error instanceof Error) {
    return { message: error.message }
  }
  return { message: 'An unknown error occurred' }
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// --- Request interceptor -------------------------------------------------- //
api.interceptors.request.use(
  (config) => {
    // Example hook: attach an auth token if one is present.
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// --- Response interceptor ------------------------------------------------- //
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    const normalized = normalizeError(error)
    // Centralised side effects (logging, global toast) can be added here.
    if (normalized.status === 401) {
      // e.g. clear session / redirect to login.
    }
    return Promise.reject(normalized)
  },
)

// --- Typed convenience helpers -------------------------------------------- //

export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.get<T>(url, config)
  return response.data
}

export async function post<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await api.post<T>(url, body, config)
  return response.data
}

export async function put<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await api.put<T>(url, body, config)
  return response.data
}

export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await api.delete<T>(url, config)
  return response.data
}

export default api