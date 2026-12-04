import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// The monorepo root .env (shared with docker compose) gives the API port for the dev proxy
const rootEnv = loadEnv('development', fileURLToPath(new URL('../..', import.meta.url)), 'API_')

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': `http://localhost:${rootEnv.API_PORT ?? '3000'}`,
      '/signal': {
        target: `http://localhost:${rootEnv.API_PORT ?? '3000'}`,
        ws: true
      },
    },
  },
})
