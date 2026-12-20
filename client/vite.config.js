import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { PORT = '3000' } = loadEnv(mode, '../server', 'PORT')
  return {
    plugins: [tailwindcss()],
    server: { proxy: { '/api': `http://127.0.0.1:${PORT}` } },
  }
})
