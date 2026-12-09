import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// React-приложение разрабатывается на 5173, API — на 5080.
// Сборка кладётся в wwwroot ASP.NET Core, поэтому в production
// клиент и сервер работают на одном origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
      '/images': {
        target: 'http://localhost:5080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../DostavkaPRO/wwwroot',
    emptyOutDir: true,
    sourcemap: false,
  },
});
