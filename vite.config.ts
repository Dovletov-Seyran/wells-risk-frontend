import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/wells-risk-frontend/' : '/',
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://localhost:18080',
      '/wells-criteria': { target: 'http://localhost:19000', changeOrigin: true },
    },
  },
  plugins: [react()],
}))
