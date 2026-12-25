import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/health/order': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: () => '/health',
      },
      '/payment-api': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/payment-api/, ''),
      },
      '/health/payment': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        rewrite: () => '/health',
      },
      '/health/ppob': {
        target: 'http://localhost:3003',
        changeOrigin: true,
        rewrite: () => '/health',
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
