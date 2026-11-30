import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distServerDir = path.join(rootDir, 'dist-server');
const releaseDir = path.join(rootDir, 'release');

fs.mkdirSync(distServerDir, { recursive: true });
fs.mkdirSync(releaseDir, { recursive: true });

const tscBin = path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc');
const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');

console.log('[1/4] Building frontend (dist/)...');
execFileSync(process.execPath, [tscBin, '-b'], { stdio: 'inherit', cwd: rootDir });
execFileSync(process.execPath, [viteBin, 'build'], { stdio: 'inherit', cwd: rootDir });

console.log('[2/4] Bundling standalone Node backend (dist-server/prodServer.cjs)...');
execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'build-server.mjs')], {
  stdio: 'inherit',
  cwd: rootDir,
});

console.log('[3/4] Collecting dist/ assets for single-file EXE embedding...');
const assets = {};
function walkDist(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkDist(full);
    } else if (ent.isFile()) {
      const relFromRoot = path.relative(rootDir, full).replace(/\\/g, '/');
      assets[relFromRoot] = relFromRoot;
    }
  }
}
walkDist(distDir);

const outputExe = path.join(releaseDir, 'AI-Command-Office.exe');
const seaConfigPath = path.join(distServerDir, 'sea-config.json');
const seaConfig = {
  main: 'dist-server/prodServer.cjs',
  output: path.relative(rootDir, outputExe).replace(/\\/g, '/'),
  disableExperimentalSEAWarning: true,
  useCodeCache: false,
  assets,
};

fs.writeFileSync(seaConfigPath, JSON.stringify(seaConfig, null, 2), 'utf-8');
console.log(`   Embedded ${Object.keys(assets).length} frontend files into SEA config.`);

console.log('[4/4] Building single-file Windows executable (node --build-sea)...');
execFileSync(process.execPath, ['--build-sea', seaConfigPath], {
  stdio: 'inherit',
  cwd: rootDir,
});

// Copy .env.example next to the EXE for convenient portability
fs.copyFileSync(
  path.join(rootDir, '.env.example'),
  path.join(releaseDir, '.env.example')
);

const stat = fs.statSync(outputExe);
console.log('');
console.log('==============================================================');
console.log(`✓ DONE! Standalone EXE created: ${outputExe}`);
console.log(`  Size: ${(stat.size / (1024 * 1024)).toFixed(1)} MB`);
console.log('  Copy AI-Command-Office.exe to any Windows PC and double-click!');
console.log('==============================================================');
