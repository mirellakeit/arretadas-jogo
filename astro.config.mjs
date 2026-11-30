// Configuração do Astro. Para este protótipo, nada precisa ser mudado aqui.
import { defineConfig } from 'astro/config';

export default defineConfig({
  vite: {
    server: {
      watch: {
        usePolling: process.platform === 'win32',
        interval: 500,
      },
    },
  },
});
