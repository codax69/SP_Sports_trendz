import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

let accessToken = null
let onAuthExpired = null
let refreshPromise = null

export const setAccessToken = (token) => {
  accessToken = token || null
}

export const getAccessToken = () => accessToken

export const setOnAuthExpired = (callback) => {
  onAuthExpired = callback
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

const GET_CACHE_MAX = 64
const getCache = new Map()

function buildCacheKey(url, params = {}) {
  const sortedParams = Object.keys(params)
    .sort()
    .map((k) => `${k}=${String(params[k])}`)
    .join('&')
  return sortedParams ? `${url}?${sortedParams}` : url
}

export async function cachedGet(url, config = {}, ttlMs = 60_000) {
  const key = buildCacheKey(url, config.params)
  const now = Date.now()
  const cached = getCache.get(key)
  if (cached && cached.expiresAt > now) {
    // Refresh LRU order
    getCache.delete(key)
    getCache.set(key, cached)
    return cached.response
  }
  if (cached) {
    getCache.delete(key)
  }
  const response = await api.get(url, config)
  if (getCache.size >= GET_CACHE_MAX) {
    const oldestKey = getCache.keys().next().value
    getCache.delete(oldestKey)
  }
  getCache.set(key, { response, expiresAt: now + ttlMs })
  return response
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

const isAuthEndpoint = (url = '') =>
  ['/auth/login/', '/admin/login/', '/auth/register/', '/auth/token/refresh/', '/auth/password/'].some((path) =>
    url.includes(path)
  )

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const status = error.response?.status
    if (status !== 401 || !original || original._retry || isAuthEndpoint(original.url)) {
      return Promise.reject(error)
    }
    original._retry = true
    try {
      if (!refreshPromise) {
        refreshPromise = axios.post(
          `${API_BASE_URL}/auth/token/refresh/`,
          {},
          { withCredentials: true }
        ).finally(() => {
          refreshPromise = null
        })
      }
      const { data } = await refreshPromise
      setAccessToken(data.access)
      original.headers.Authorization = `Bearer ${data.access}`
      return api(original)
    } catch (refreshError) {
      setAccessToken(null)
      if (onAuthExpired) onAuthExpired()
      return Promise.reject(refreshError)
    }
  }
)

export function extractError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!data) return fallback
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  const first = Object.entries(data)[0]
  if (!first) return fallback
  const [field, value] = first
  const message = Array.isArray(value) ? value[0] : String(value)
  return `${field.replace(/_/g, ' ')}: ${message}`
}
