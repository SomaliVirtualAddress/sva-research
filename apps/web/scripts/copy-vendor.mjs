// MapLibre 6 runs its tile worker from a separate module file. Bundlers don't emit it,
// so we serve the package's own copy from /public/vendor (regenerated on dev/build).
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const dist = path.dirname(require.resolve('maplibre-gl/package.json'));
const out = path.join(import.meta.dirname, '..', 'public', 'vendor');
mkdirSync(out, { recursive: true });
copyFileSync(path.join(dist, 'dist', 'maplibre-gl-worker.mjs'), path.join(out, 'maplibre-gl-worker.mjs'));
console.log('copied maplibre-gl-worker.mjs → public/vendor');
