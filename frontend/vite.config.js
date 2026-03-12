import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5175,
    strictPort: true,
    // HMR kapalı — Safari'de WebSocket bağlantısı başarısız olunca
    // /@vite/client ve /@react-refresh scriptleri çöküyor ve beyaz ekran oluşuyor.
    // Bu ayar ile HMR devre dışı kalır, sayfa tüm tarayıcılarda düzgün yüklenir.
    // Kod değişikliklerinde manuel yenileme (F5) gerekir.
    hmr: false,
    // Safari ve tüm tarayıcılar için proxy - CORS/same-origin sorununu tamamen çözer
    proxy: {
      '/auth': { target: 'http://127.0.0.1:4000', changeOrigin: true },
      '/api': { target: 'http://127.0.0.1:4000', changeOrigin: true },
      '/ai-plan': { target: 'http://127.0.0.1:4000', changeOrigin: true },
      '/chat': { target: 'http://127.0.0.1:4000', changeOrigin: true },
      '/chatbot': { target: 'http://127.0.0.1:4000', changeOrigin: true },
      '/sentiment': { target: 'http://127.0.0.1:4000', changeOrigin: true }
    }
  },
  build: {
    // Safari 15+ uyumluluğu için build hedefi
    target: ['es2020', 'safari15']
  }
})
