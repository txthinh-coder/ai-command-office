import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'dist-server');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(rootDir, 'server', 'prodServer.ts')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outfile: path.join(outDir, 'prodServer.cjs'),
  external: ['node:sea'],
  logLevel: 'info',
});

console.log('✓ Built production server bundle: dist-server/prodServer.cjs');
