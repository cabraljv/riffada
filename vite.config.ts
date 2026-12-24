import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { localRecordings } from './dev/local-recordings'

export default defineConfig(({ mode }) => ({
  // Relative paths: the build works in any folder (GitHub Pages, homelab and so on).
  base: './',
  plugins: [react(), localRecordings(loadEnv(mode, '.', 'RIFFADA_').RIFFADA_RECORDINGS)],
  // In development the API runs alongside: cd api && DATABASE_URL=... PORT=8088 go run .
  server: {
    proxy: { '/api': 'http://127.0.0.1:8088' },
    // Worktrees of other branches: touching them does not reload this page. Only the ones from here down, because the
    // project itself may be one of them.
    watch: { ignored: [`${import.meta.dirname.replaceAll('\\', '/')}/.claude/**`] },
  },
  build: { chunkSizeWarningLimit: 1100, rolldownOptions: { input: ['index.html', 'landing/index.html'] } },
  test: { setupFiles: './tests/setup.ts' },
}))
