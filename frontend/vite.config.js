import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],

  server: {
    proxy: {
      // This matches your VITE_API_BASE_URL
      '/api/v1': {
        target: 'http://localhost:3000', // Your real backend origin
        changeOrigin: true,
        // 👈 This removes the first "/api/v1" so it doesn't double up
        rewrite: (path) => path.replace(/^\/api\/v1/, '')
      }
    }
  }
})
