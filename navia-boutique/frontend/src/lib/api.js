import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
export const api = axios.create({ baseURL: apiBaseUrl })

export const TOKEN_KEY = 'boutique_token'
export const PROFILE_KEY = 'boutique_profile'

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// An expired / invalid token: clear it so the UI falls back to the logged-out state.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(PROFILE_KEY)
      window.dispatchEvent(new Event('navia:logout'))
    }
    return Promise.reject(err)
  },
)

/** Human readable message from an axios / JS error. */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) return err.response.data.message
  if (err?.code === 'ERR_NETWORK') return 'Cannot reach the server. Is the backend running on port 5000?'
  return err?.message && !err.message.startsWith('Request failed') ? err.message : fallback
}

/** Product image URLs may be absolute (uploads) or relative to the frontend (/catalog/...). */
export function imageSrc(url) {
  return url || '/placeholder-product.svg'
}

export default api
