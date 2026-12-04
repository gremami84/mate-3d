import { defineConfig } from 'vite'

export default defineConfig({
  // rutas relativas: el build funciona servido desde cualquier subcarpeta
  base: './',
  server: {
    watch: {
      // Windows: fs.watch tira EBUSY cuando un archivo está bloqueado
      // (perfiles de Chrome, guardados atómicos). Polling evita el crash.
      usePolling: true,
      interval: 350,
      ignored: [
        '**/.review/**',
        '**/.chrome-profile-*/**',
        '**/.*.tmpdir/**',
        '**/*.tmp',
        '**/node_modules/**',
        '**/dist/**',
      ],
    },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
})
