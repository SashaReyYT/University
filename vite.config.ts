import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import api from './api/index'

export default defineConfig({
  build: {
    rollupOptions: { output: { manualChunks: { supabase: ['@supabase/supabase-js'] } } },
  },
  server: {
    watch: { ignored: ['**/.testpg/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.testpg/**', '**/supabase/.temp/**'] },
  },
  plugins: [
    react(),
    {
      name: 'local-api',
      configureServer(server) {
        const env = loadEnv(server.config.mode, process.cwd(), ['DATABASE_URL', 'VITE_SUPABASE_'])
        for (const key of ['DATABASE_URL', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']) {
          process.env[key] ??= env[key] ?? ''
        }
        server.middlewares.use((req, res, next) => {
          if (/^\/api(?:[/?]|$)/.test(req.url ?? '')) api(req, res)
          else next()
        })
      },
    },
  ],
})
