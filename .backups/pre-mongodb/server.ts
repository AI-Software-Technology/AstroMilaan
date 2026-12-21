import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import { apiRouter } from './server/routes/api';
import { seedDatabase } from './server/db/seed';

async function startServer() {
  const app = express();

  // Run database migration and safe seeding
  seedDatabase();

  // Express JSON parser
  app.use(express.json());

  // Mount backend API routes on /api
  app.use('/api', apiRouter);

  // Parse command line arguments for port and host (control plane passes --port 3000 --host 0.0.0.0)
  const args = process.argv.slice(2);
  let port = Number(process.env.PORT) || 3000;
  let host = process.env.HOST || '0.0.0.0';

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--port' && i + 1 < args.length) {
      const parsed = parseInt(args[i + 1], 10);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed < 65536) port = parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = parseInt(arg.slice(7), 10);
      if (!Number.isNaN(parsed) && parsed > 0 && parsed < 65536) port = parsed;
    } else if (arg === '--host' && i + 1 < args.length) {
      if (args[i + 1]) host = args[i + 1];
    } else if (arg.startsWith('--host=')) {
      host = arg.slice(7);
    }
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');
  const publicImagesDir = path.resolve(process.cwd(), 'public', 'images');

  // Always serve static images directly (supports both /images/* and legacy /src/assets/images/* in dev & prod)
  if (fs.existsSync(publicImagesDir)) {
    app.use('/images', express.static(publicImagesDir, { maxAge: isProduction ? '7d' : 0 }));
    app.use('/src/assets/images', express.static(publicImagesDir, { maxAge: isProduction ? '7d' : 0 }));
  }

  if (!isProduction || !fs.existsSync(distDir)) {
    // Development mode: Mount Vite middleware
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        allowedHosts: true as const,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production mode: Serve built static assets
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, host, () => {
    console.log(`[Server] Full-stack server running on http://${host}:${port}`);
    console.log(`[Server] Admin login available at http://${host}:${port}/admin/login`);
  });
}

startServer().catch((err) => {
  console.error('[Server Error] Failed to start server:', err);
  process.exit(1);
});
