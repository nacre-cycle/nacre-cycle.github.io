// Construction de Nacre : `npm run build` produit dist/, prêt à mettre en ligne (GitHub Pages).
import { defineConfig } from 'vite';
export default defineConfig({ base: './', build: { outDir: 'dist', sourcemap: false } });
