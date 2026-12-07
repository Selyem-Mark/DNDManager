import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server:{
    port:5173,
    proxy:{
      '/api': 'http://localhost:9090',
      '/h2': 'http://localhost:9090'
    }
  }
})
