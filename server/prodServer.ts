import { execFile } from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createAiOfficeHandler } from './aiMiddleware';

interface NodeSeaModule {
  isSea?: () => boolean;
  getRawAsset?: (key: string) => ArrayBuffer;
  getAssetKeys?: () => string[];
}

declare const require: ((id: string) => unknown) | undefined;

function loadSeaModule(): NodeSeaModule | null {
  try {
    if (typeof require === 'function') {
      return require('node:sea') as NodeSeaModule;
    }
    return null;
  } catch {
    return null;
  }
}

const MIME_MAP: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function getMime(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_MAP[ext] || 'application/octet-stream';
}

function openBrowserUrl(url: string): void {
  if (process.platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', url], { windowsHide: true }, () => {});
  } else if (process.platform === 'darwin') {
    execFile('open', [url], () => {});
  } else {
    execFile('xdg-open', [url], () => {});
  }
}

const seaMod = loadSeaModule();
const runningAsSea = Boolean(seaMod?.isSea && seaMod.isSea());

// In single-file .exe mode, keep .env / logs / projects next to the .exe file!
const runtimeRoot = runningAsSea
  ? path.dirname(process.execPath)
  : process.cwd();
const distDir = path.join(runtimeRoot, 'dist');

// Build embedded asset lookup map when running as single-file .exe
const embeddedAssetKeys = new Set<string>(
  runningAsSea && seaMod?.getAssetKeys ? seaMod.getAssetKeys() : []
);

function readStaticAsset(urlPath: string): { buf: Buffer; mime: string } | null {
  const normalized = urlPath.replace(/^\/+/, '').split('?')[0];
  const rel = normalized || 'index.html';
  if (rel.includes('..')) return null;

  if (runningAsSea && seaMod?.getRawAsset) {
    const exactKey = `dist/${rel}`;
    if (embeddedAssetKeys.has(exactKey)) {
      return {
        buf: Buffer.from(seaMod.getRawAsset(exactKey)),
        mime: getMime(rel),
      };
    }
    // SPA fallback for client routes without extension
    if (!path.extname(rel) && embeddedAssetKeys.has('dist/index.html')) {
      return {
        buf: Buffer.from(seaMod.getRawAsset('dist/index.html')),
        mime: 'text/html; charset=utf-8',
      };
    }
    return null;
  }

  // Standard filesystem dist/ serving (Online / Render / Docker / npm start)
  const fullPath = path.resolve(distDir, rel);
  if (
    fullPath.startsWith(path.resolve(distDir)) &&
    fs.existsSync(fullPath) &&
    fs.statSync(fullPath).isFile()
  ) {
    return {
      buf: fs.readFileSync(fullPath),
      mime: getMime(fullPath),
    };
  }
  const indexHtml = path.join(distDir, 'index.html');
  if (!path.extname(rel) && fs.existsSync(indexHtml)) {
    return {
      buf: fs.readFileSync(indexHtml),
      mime: 'text/html; charset=utf-8',
    };
  }
  return null;
}

const apiHandler = createAiOfficeHandler(runtimeRoot);

const server = http.createServer((req, res) => {
  void apiHandler(req, res, () => {
    const cleanUrl = (req.url || '/').split('?')[0];
    const asset = readStaticAsset(cleanUrl);
    if (!asset) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('404 Not Found');
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', asset.mime);
    if (cleanUrl.startsWith('/assets/')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    res.end(asset.buf);
  });
});

const isCloudEnv = Boolean(
  process.env.RENDER ||
    process.env.RAILWAY_ENVIRONMENT ||
    process.env.FLY_APP_NAME ||
    process.env.KOYEB_APP_NAME ||
    process.env.NODE_ENV === 'production'
);
const basePort = Number(process.env.PORT || 5173);
const host = process.env.HOST || (runningAsSea ? '127.0.0.1' : '0.0.0.0');

function startListening(port: number, retriesLeft: number): void {
  server.once('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && retriesLeft > 0 && !process.env.PORT) {
      startListening(port + 1, retriesLeft - 1);
      return;
    }
    console.error('Khong the khoi dong server:', err.message);
    process.exit(1);
  });

  server.listen(port, host, () => {
    const displayHost = host === '0.0.0.0' ? 'localhost' : host;
    const url = `http://${displayHost}:${port}`;
    console.log('');
    console.log('==============================================================');
    console.log('   BIDV AI COMMAND OFFICE — MULTI-AGENT ORCHESTRATOR');
    console.log(`   Mode   : ${runningAsSea ? 'Portable Standalone (.exe)' : 'Production Web Server'}`);
    console.log(`   URL    : ${url}`);
    console.log(`   Data   : ${runtimeRoot}`);
    console.log('   Press Ctrl+C to stop.');
    console.log('==============================================================');
    console.log('');

    if (runningAsSea || (!isCloudEnv && process.env.AUTO_OPEN_BROWSER === '1')) {
      openBrowserUrl(url);
    }
  });
}

startListening(basePort, 5);
