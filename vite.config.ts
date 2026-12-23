import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Caminhos relativos: o build funciona em qualquer pasta (GitHub Pages, homelab, etc).
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1100 },
})
