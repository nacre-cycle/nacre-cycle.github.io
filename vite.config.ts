// Construction de Nacre : `npm run build` produit dist/, prêt à mettre en ligne (GitHub Pages).
// base './' : l'app marche quel que soit le dossier où elle est servie.
import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/** Écrit dist/sw.js avec la liste des fichiers produits (ouverture hors ligne) et la version. */
function serviceWorker(): Plugin {
  return {
    name: 'nacre-sw',
    apply: 'build',
    closeBundle() {
      const dist = path.resolve('dist');
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, e.name);
          if (e.isDirectory()) walk(p);
          else files.push(path.relative(dist, p).split(path.sep).join('/'));
        }
      };
      walk(dist);
      const list = ['./', ...files.filter((f) => f !== 'sw.js' && !f.endsWith('.map')).sort()];
      const version = fs.readFileSync('js/core.ts', 'utf8').match(/APP_VERSION = '([^']+)'/)?.[1];
      if (!version) throw new Error('APP_VERSION introuvable');
      const sw = fs.readFileSync('sw.js', 'utf8')
        .replace(/const VERSION = '[^']*';/, `const VERSION = 'nacre-${version}';`)
        .replace(/const FILES = \[[^\]]*\];/, `const FILES = ${JSON.stringify(list)};`);
      fs.writeFileSync(path.join(dist, 'sw.js'), sw);
    },
  };
}

export default defineConfig({ base: './', build: { outDir: 'dist', sourcemap: false, assetsInlineLimit: 0 }, plugins: [serviceWorker()] });
