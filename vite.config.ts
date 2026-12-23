import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Caminhos relativos: o build funciona em qualquer pasta (GitHub Pages, homelab, etc).
  base: './',
  plugins: [react()],
  // Em desenvolvimento, a API roda ao lado: cd api && DATABASE_URL=... PORTA=8088 go run .
  server: {
    proxy: { '/api': 'http://127.0.0.1:8088' },
    // Cópias de trabalho de outros ramos: mexer nelas não recarrega esta página
    watch: { ignored: ['**/.claude/**'] },
  },
  build: { chunkSizeWarningLimit: 1100 },
})
