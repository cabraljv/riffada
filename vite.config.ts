import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { gravacoesLocais } from './dev/gravacoes-locais'

export default defineConfig(({ mode }) => ({
  // Caminhos relativos: o build funciona em qualquer pasta (GitHub Pages, homelab, etc).
  base: './',
  plugins: [react(), gravacoesLocais(loadEnv(mode, '.', 'RIFFADA_').RIFFADA_GRAVACOES)],
  // Em desenvolvimento, a API roda ao lado: cd api && DATABASE_URL=... PORTA=8088 go run .
  server: {
    proxy: { '/api': 'http://127.0.0.1:8088' },
    // Cópias de trabalho de outros ramos: mexer nelas não recarrega esta página. Só as daqui para baixo, porque o
    // próprio projeto pode ser uma delas.
    watch: { ignored: [`${import.meta.dirname.replaceAll('\\', '/')}/.claude/**`] },
  },
  build: { chunkSizeWarningLimit: 1100, rolldownOptions: { input: ['index.html', 'landing/index.html'] } },
}))
