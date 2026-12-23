import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import api from './api/index'

export default defineConfig({
  server: {
    watch: { ignored: ['**/.testpg/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.testpg/**', '**/supabase/.temp/**'] },
  },
  plugins: [
    react(),
    {
      name: 'local-api',
      configureServer(server) {
        const env = loadEnv(server.config.mode, process.cwd(), 'DATABASE_URL')
        process.env.DATABASE_URL ??= env.DATABASE_URL ?? ''
        server.middlewares.use((req, res, next) => {
          if (/^\/api(?:[/?]|$)/.test(req.url ?? '')) api(req, res)
          else next()
        })
      },
    },
  ],
})
