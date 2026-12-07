import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function collectStaticShellAssets(distDir: string): string[] {
  const explicitBase = [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    '/icon.svg',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-maskable-512x512.png',
    '/apple-touch-icon.png',
  ];

  const assetPaths = new Set<string>(explicitBase);
  const assetsDir = path.join(distDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(js|css|svg|png|woff2?)$/i.test(entry.name)) {
          const rel = '/' + path.relative(distDir, full).replace(/\\/g, '/');
          // Explicitly exclude any specification attachments under /assets/aistudio
          if (!rel.startsWith('/assets/aistudio/')) {
            assetPaths.add(rel);
          }
        }
      }
    };
    walk(assetsDir);
  }

  return Array.from(assetPaths).sort();
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Injects exact explicit static-shell asset allowlist & versioned cache name into dist/sw.js
      {
        name: 'yompaa-static-shell-sw',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const swPath = path.join(distDir, 'sw.js');
          if (!fs.existsSync(swPath)) return;

          const staticAssets = collectStaticShellAssets(distDir);
          const hash = crypto
            .createHash('sha256')
            .update(staticAssets.join('|'))
            .digest('hex')
            .slice(0, 12);
          const cacheName = `yompaa-shell-v1-${hash}`;

          const rawSw = fs.readFileSync(swPath, 'utf8');
          const updatedSw = rawSw
            .replace("'__YOMPAA_SHELL_CACHE_NAME__'", JSON.stringify(cacheName))
            .replace(
              /\/\*__YOMPAA_STATIC_ASSETS__\*\/[\s\S]*?\];/,
              `${JSON.stringify(staticAssets, null, 2)};`,
            );
          fs.writeFileSync(swPath, updatedSw, 'utf8');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
