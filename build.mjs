/**
 * RANGEL KART — bundle build script.
 *
 *   node build.mjs          # production build -> dist/bundle.js
 *   node build.mjs --watch  # rebuild on change
 *
 * Uses esbuild (installed via `npm install`) and resolves:
 *   - `phaser`            -> global `window.Phaser` (loaded from the CDN <script> in index.html)
 *   - `@pillowfort/web-kit/*` -> vendored copies in `vendor/pillowfort/*`
 *
 * The original game bundle was produced the same way (esbuild, phaser global shim).
 */
import { build, context } from 'esbuild';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));

const phaserShimPlugin = {
  name: 'phaser-global-shim',
  setup(b) {
    // `phaser` is loaded from CDN as a global; re-export the global so ESM imports work.
    b.onResolve({ filter: /^phaser$/ }, () => ({
      path: resolve(root, 'vendor/phaser-global-shim.js'),
    }));
    // @pillowfort/web-kit/* is not published; use the vendored copies.
    b.onResolve({ filter: /^@pillowfort\/web-kit\/(.+)$/ }, (args) => {
      const name = args.path.split('/').pop();
      const candidate = resolve(root, 'vendor/pillowfort', `${name}.ts`);
      if (existsSync(candidate)) return { path: candidate };
      return null;
    });
  },
};

const common = {
  entryPoints: [resolve(root, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  outfile: resolve(root, 'dist/bundle.js'),
  charset: 'utf8',
  legalComments: 'inline',
  logLevel: 'info',
  plugins: [phaserShimPlugin],
};

const watch = process.argv.includes('--watch');

if (watch) {
  const ctx = await context(common);
  await ctx.watch();
  console.log('[build] watching src/ ...');
} else {
  await build(common);
  console.log('[build] dist/bundle.js actualizado');
}
