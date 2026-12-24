// In development Vite forwards both paths to VITE_API_URL without requiring CORS.
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'
export const endpoint = import.meta.env.DEV ? window.location.origin : apiUrl.replace(/\/$/, '')
