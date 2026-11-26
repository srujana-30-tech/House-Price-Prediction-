import axios from 'axios'

// ─── API base URL ──────────────────────────────────────────────────────────
// In production (Vercel), VITE_API_URL must be set to the Render backend URL.
// In local dev, the Vite proxy forwards /api/* → localhost:8000.
const BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60s — Render free tier can take 30s to wake from sleep
  headers: { 'Content-Type': 'application/json' },
})

// ─── Response interceptor: surface friendly errors ─────────────────────────
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (!err.response) {
      // Network error / backend sleeping
      err.friendlyMessage =
        'Cannot reach the server. The backend may be waking up (Render free tier sleeps after 15 min). Please wait 30 seconds and try again.'
    } else if (err.response.status === 422) {
      const detail = err.response.data?.detail
      if (Array.isArray(detail)) {
        err.friendlyMessage = detail
          .map((d) => `${d.loc?.slice(-1)[0] ?? 'field'}: ${d.msg}`)
          .join(' | ')
      } else {
        err.friendlyMessage = typeof detail === 'string' ? detail : 'Validation error — check your inputs.'
      }
    } else if (err.response.status >= 500) {
      err.friendlyMessage = `Server error (${err.response.status}). Check the backend logs on Render.`
    } else {
      err.friendlyMessage = err.response?.data?.detail || err.message
    }
    return Promise.reject(err)
  }
)

export const getHealth            = ()     => api.get('/health').then(r => r.data)
export const getSchema            = ()     => api.get('/schema').then(r => r.data)
export const predict              = (data) => api.post('/predict', data).then(r => r.data)
export const getMetrics           = ()     => api.get('/metrics').then(r => r.data)
export const getModelComparison   = ()     => api.get('/model-comparison').then(r => r.data)
export const getFeatureImportance = ()     => api.get('/feature-importance').then(r => r.data)
export const getCVResults         = ()     => api.get('/cv-results').then(r => r.data)
export const getResiduals         = ()     => api.get('/residuals').then(r => r.data)
export const getActualVsPredicted = ()     => api.get('/actual-vs-predicted').then(r => r.data)
export const whatIf               = (data) => api.post('/what-if', data).then(r => r.data)

export default api
