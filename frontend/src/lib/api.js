import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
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
