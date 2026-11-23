import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    modules: {
      generateScopedName: '[name]_[local]__[hash:base64:4]',
    },
  },
  // 빌드 결과는 저장소 맨 위 dist (바꾸면 vercel.json 의 outputDirectory 도 같이 바꾼다)
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  server: {
    port: 5185,
  },
});
