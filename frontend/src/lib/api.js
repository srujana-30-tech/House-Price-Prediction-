import axios from 'axios'

// In production (Vercel), VITE_API_URL is set to the Render backend URL.
// In development, it's undefined so we use '/api' (proxied by Vite to localhost:8000).
const BASE_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
})

export const getHealth        = ()       => api.get('/health').then(r => r.data)
export const getSchema        = ()       => api.get('/schema').then(r => r.data)
export const predict          = (data)   => api.post('/predict', data).then(r => r.data)
export const getMetrics       = ()       => api.get('/metrics').then(r => r.data)
export const getModelComparison = ()     => api.get('/model-comparison').then(r => r.data)
export const getFeatureImportance = ()   => api.get('/feature-importance').then(r => r.data)
export const getCVResults     = ()       => api.get('/cv-results').then(r => r.data)
export const getResiduals     = ()       => api.get('/residuals').then(r => r.data)
export const getActualVsPredicted = ()   => api.get('/actual-vs-predicted').then(r => r.data)
export const whatIf           = (data)   => api.post('/what-if', data).then(r => r.data)

export default api
