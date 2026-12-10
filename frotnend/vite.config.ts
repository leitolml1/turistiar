import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Función en vez de objeto: agrupa también las dependencias transitivas
        // (@aws-amplify/*, @smithy/*, etc.) y no solo los puntos de entrada.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) {
            return 'react';
          }
          if (/[\\/]node_modules[\\/](aws-amplify|@aws-amplify|@aws-sdk|@aws-crypto|@smithy)[\\/]/.test(id)) {
            return 'amplify';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    fs: {
      // Permite leer amplify_outputs.json y tipos de amplify/ en el directorio padre
      allow: ['..'],
    },
  },
});
