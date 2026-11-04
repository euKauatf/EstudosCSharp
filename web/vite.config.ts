import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // em desenvolvimento, o Vite repassa /api para a API em ASP.NET (pasta ../api)
    proxy: {
      '/api': 'http://localhost:5090',
    },
  },
  build: {
    // no Vercel o site sai em dist/; localmente, vai direto para a pasta que a API serve
    outDir: process.env.VERCEL ? 'dist' : '../api/wwwroot',
    emptyOutDir: true,
    // as 14 lições em Markdown entram no bundle; o tamanho é texto, não dependência
    chunkSizeWarningLimit: 1500,
  },
})
