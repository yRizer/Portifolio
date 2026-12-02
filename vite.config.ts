import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// build: base relativo, funciona no GitHub Pages (/Portifolio/).
// dev: servido em /Portifolio/ para o app PinhalTour (public/pinhaltour, gerado com npm run build:app)
// achar os próprios arquivos no mesmo caminho que terá no GitHub Pages.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === 'serve' ? '/Portifolio/' : './',
  build: {
    rollupOptions: {
      // página principal + página do app PinhalTour (app/)
      input: { main: 'index.html', app: 'app/index.html' },
    },
  },
}))
