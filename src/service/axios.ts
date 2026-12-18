import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { CsrfToken } from '@/type/auth'

const baseURL = import.meta.env.VITE_API_URL
const REQUEST_TIMEOUT_MS = 25000

const commonConfig = {
  baseURL,
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
}

export const api = axios.create(commonConfig)
export const baseApi = axios.create(commonConfig)

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

let csrfToken: string | null = null
let csrfPromise: Promise<string | null> | null = null

/** Clears the cached CSRF token (call on logout or session expiry). */
export const clearCsrfToken = () => {
  csrfToken = null
  csrfPromise = null
}

/** Fetches the access-session CSRF token once and shares it between callers. */
export const getAccessCsrfToken = async (force = false): Promise<string | null> => {
  if (force) clearCsrfToken()
  if (csrfToken) return csrfToken
  if (!csrfPromise) {
    csrfPromise = baseApi
      .get<CsrfToken>('/auth/access/csrf')
      .then(({ data }) => {
        csrfToken = data.csrfToken || null
        return csrfToken
      })
      .catch(() => null)
      .finally(() => {
        csrfPromise = null
      })
  }
  return csrfPromise
}

api.interceptors.request.use(async (config) => {
  const method = (config.method ?? 'get').toUpperCase()
  if (!safeMethods.has(method)) {
    const token = await getAccessCsrfToken()
    if (token) config.headers['X-CSRF-Token'] = token
  }
  return config
})

const isCsrfFailure = (error: AxiosError) => {
  if (error.response?.status !== 403) return false
  const data = error.response.data as { error?: unknown } | undefined
  return /csrf/i.test(typeof data?.error === 'string' ? data.error : JSON.stringify(data ?? ''))
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as (InternalAxiosRequestConfig & { _csrfRetry?: boolean }) | undefined

    if (config && !config._csrfRetry && isCsrfFailure(error)) {
      config._csrfRetry = true
      const token = await getAccessCsrfToken(true)
      if (token) {
        config.headers['X-CSRF-Token'] = token
        return api.request(config)
      }
    }

    const status = error.response?.status
    const url = error.config?.url ?? ''
    if (status === 401) {
      clearCsrfToken()
      if (!url.includes('/auth/me') && window.location.pathname !== '/login') {
        window.dispatchEvent(new Event('nova:auth-expired'))
      }
    }

    return Promise.reject(error)
  },
)
