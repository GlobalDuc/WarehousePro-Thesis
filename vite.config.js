import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    basicSsl() 
  ],
  server: {
    host: true, 
    port: 5173,
    // 👇 CẤU HÌNH PROXY QUAN TRỌNG Ở ĐÂY
    proxy: {
      '/api': {
        target: 'https://localhost:7261', 
        changeOrigin: true,
        secure: false,
      },
      '/hubs': { 
        target: 'https://localhost:7261',
        changeOrigin: true,
        secure: false,
        ws: true
      }
    }
  }
})