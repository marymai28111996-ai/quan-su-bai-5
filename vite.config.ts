import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Serves ./public/* paths in Vite dev so standalone relative ./public/...
      // image URLs resolve cleanly in the preview as well as file:// / root servers.
      {
        name: 'serve-dot-public-prefix',
        configureServer(server) {
          server.middlewares.use('/public', (req, res, next) => {
            const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
            const filePath = path.resolve(__dirname, 'public', '.' + urlPath);
            const publicRoot = path.resolve(__dirname, 'public');
            if (filePath.startsWith(publicRoot) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              const ext = path.extname(filePath).toLowerCase();
              const mime: Record<string, string> = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.webp': 'image/webp',
                '.svg': 'image/svg+xml',
                '.html': 'text/html; charset=utf-8',
              };
              if (mime[ext]) res.setHeader('Content-Type', mime[ext]);
              fs.createReadStream(filePath).pipe(res);
              return;
            }
            next();
          });
        },
        apply: 'serve',
      },
      // Copies src/assets into dist/ and public/ into dist/public/ so ./public/...
      // URLs resolve in production builds as well as standalone root opens.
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
          const publicDir = path.resolve(__dirname, 'public');
          const distPublic = path.resolve(distDir, 'public');
          if (fs.existsSync(distDir) && fs.existsSync(publicDir)) {
            fs.cpSync(publicDir, distPublic, {recursive: true, force: true});
          }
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
