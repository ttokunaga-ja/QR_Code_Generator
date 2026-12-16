import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { seoPlugin } from './seo.config.ts';

export default defineConfig({
  // Absolute base so hashed asset URLs survive the Cloudflare Workers SPA
  // fallback (/* -> /index.html) even on deep paths.
  base: '/',
  plugins: [
    react(),
    seoPlugin(),
    {
      name: 'remove-css-crossorigin',
      transformIndexHtml(html) {
        return html.replace(/<link rel="stylesheet" crossorigin=""/g, '<link rel="stylesheet"');
      },
    },
  ],
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'build',
    rolldownOptions: {
      output: {
        // Split rarely-changing vendor code into its own long-lived cache
        // entry so app-only deploys don't bust the (large) MUI/React chunk.
        codeSplitting: {
          groups: [
            { name: "mui", test: /[\\/]node_modules[\\/](@mui|@emotion)[\\/]/ },
            { name: "react", test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "i18n", test: /[\\/]node_modules[\\/](i18next|react-i18next)[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
});
