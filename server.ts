import { loadServerEnv } from './server/config/loadEnv';
loadServerEnv();

import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './server/routes/api';
import {
  connectToMongoDB,
  isMongoConfigured,
  registerGracefulShutdown,
  registerPostConnectBootstrap,
  startBackgroundReconnect,
} from './server/db/database';
import { seedDatabase } from './server/db/seed';
import {
  AstrologyCustomerModel,
  AstrologyCustomerOtpModel,
  AstrologyCustomerSessionModel,
} from './server/db/models';
import {
  getSqliteExportPath,
  migrateSqliteExportToMongo,
} from './server/scripts/migrateSqliteToMongo';
import { resolveCanonicalRedirectTarget } from './src/config/seoRegistry';
import {
  generateRobotsTxt,
  generateSitemapXml,
  injectSiteSeoHtml,
} from './server/utils/siteSeo';
import { smtpEmailService } from './server/services/smtpEmailService';

function parseValidPort(value?: string | number | null): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed >= 65536) return null;
  return parsed;
}

/**
 * Resolves the server listen port and host safely across:
 *  - AI Studio preview containers (where Nginx binds PORT=8080/NGINX_PORT=8080 and proxies to DEFAULT_APP_PORT=3000)
 *  - Local developer machines (default 0.0.0.0:3000, supporting PORT=<custom> or --port <custom>)
 *  - Production deployments (honoring PORT and binding 0.0.0.0)
 */
function resolveServerBindConfig(
  args: string[],
  env: NodeJS.ProcessEnv,
  isProduction: boolean
): { port: number; host: string } {
  let cliPort: number | null = null;
  let cliHost: string | null = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--port' && i + 1 < args.length) {
      cliPort = parseValidPort(args[i + 1]);
    } else if (arg.startsWith('--port=')) {
      cliPort = parseValidPort(arg.slice(7));
    } else if (arg === '--host' && i + 1 < args.length) {
      if (args[i + 1]) cliHost = args[i + 1];
    } else if (arg.startsWith('--host=')) {
      if (arg.slice(7)) cliHost = arg.slice(7);
    }
  }

  const npmConfigPort = parseValidPort(env.npm_config_port);
  const devPort = parseValidPort(env.DEV_PORT);
  const defaultAppPort = parseValidPort(env.DEFAULT_APP_PORT);
  const nginxPort = parseValidPort(env.NGINX_PORT);
  const envPort = parseValidPort(env.PORT);

  let port: number;
  if (cliPort !== null) {
    port = cliPort;
  } else if (npmConfigPort !== null) {
    port = npmConfigPort;
  } else if (isProduction) {
    port = envPort ?? defaultAppPort ?? 3000;
  } else if (devPort !== null) {
    port = devPort;
  } else if (nginxPort !== null && envPort === nginxPort) {
    // Behind the AI Studio Nginx reverse proxy, PORT=8080 belongs to Nginx;
    // Express MUST bind DEFAULT_APP_PORT (3000) to avoid EADDRINUSE and connection refused.
    port = defaultAppPort ?? 3000;
  } else {
    port = envPort ?? defaultAppPort ?? 3000;
  }

  const host = (cliHost || env.npm_config_host || env.HOST || '0.0.0.0').trim() || '0.0.0.0';
  return { port, host };
}

/**
 * Determines whether an incoming GET/HEAD path is an application HTML page route
 * (as opposed to an API endpoint, static asset, or Vite dev module request).
 */
function isHtmlPageRoute(pathname: string): boolean {
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/node_modules/') ||
    pathname.startsWith('/__vite') ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt'
  ) {
    return false;
  }
  // Skip direct requests for files with extensions (e.g. .js, .css, .png, .svg, .ico, .map, .json)
  if (/\.[a-z0-9]{2,6}$/i.test(pathname)) {
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  // Single-hop trusted reverse proxy (e.g., Cloud Run / Nginx / load balancer) so req.ip reflects the
  // real client IP for per-IP rate limiting without blindly trusting arbitrary multi-hop headers.
  app.set('trust proxy', 1);

  registerGracefulShutdown();

  // Register one-time idempotent bootstrap that executes on the first successful Atlas connection
  // (whether during startup or on lazy reconnect after Atlas Network Access is updated).
  registerPostConnectBootstrap(async () => {
    if (fs.existsSync(getSqliteExportPath())) {
      const summary = await migrateSqliteExportToMongo();
      console.log(
        `[MongoDB] Verified idempotent SQLite export sync: source=${summary.totalSource}, inserted=${summary.totalInserted}, atlasTotal=${summary.totalAtlas}.`
      );
    } else {
      await seedDatabase();
    }

    // Ensure dedicated Astrology Customer collections and unique/TTL indexes exist
    // without modifying or deleting any existing database records.
    await Promise.all([
      AstrologyCustomerModel.createCollection().catch(() => undefined),
      AstrologyCustomerSessionModel.createCollection().catch(() => undefined),
      AstrologyCustomerOtpModel.createCollection().catch(() => undefined),
    ]);
    await Promise.all([
      AstrologyCustomerModel.syncIndexes(),
      AstrologyCustomerSessionModel.syncIndexes(),
      AstrologyCustomerOtpModel.syncIndexes(),
    ]);
    console.log(
      '[MongoDB] Verified Astrology Customer collections & indexes (astrology_customers, astrology_customer_sessions, astrology_customer_otps).'
    );
  });

  // Initiate MongoDB Atlas connection without blocking port-3000 HTTP readiness.
  // Database-dependent API routes fail closed with HTTP 503 until MongoDB Atlas is connected.
  if (isMongoConfigured()) {
    void connectToMongoDB().catch(() => {
      console.info(
        '[MongoDB] Awaiting MongoDB Atlas Network Access allowlist; automatic background reconnect active (check /api/health for details).'
      );
      startBackgroundReconnect(30_000);
    });
  } else {
    console.warn(
      '[MongoDB] MONGODB_URI is not yet configured. Set MONGODB_URI and MONGODB_DB_NAME=astromilaan in server environment variables or Secrets to enable persistent database routes.'
    );
  }

  // Scoped 5 MB JSON limit strictly for Astrology Customer profile photo upload (base64 of 2 MB binary ~ 2.7 MB)
  app.use('/api/astrology/customer/profile/photo', express.json({ limit: '5mb' }));

  // Scoped 8 MB JSON limit strictly for Astrologer onboarding private document upload (base64 of 5 MB binary ~ 6.7 MB)
  app.use('/api/astrologers/apply/documents', express.json({ limit: '8mb' }));

  // Express JSON parser (default tight limit for all other routes)
  app.use(express.json());

  // Return structured JSON for oversized payloads instead of Express HTML error pages
  app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      res.status(413).json({
        error: 'Uploaded payload is too large. Profile photos must be 2 MB or smaller and verification documents must be 5 MB or smaller.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_JSON' });
      return;
    }
    next(err);
  });

  // Mount backend API routes on /api
  app.use('/api', apiRouter);

  const isProduction = process.env.NODE_ENV === 'production';
  const { port, host } = resolveServerBindConfig(process.argv.slice(2), process.env, isProduction);
  const distDir = path.resolve(process.cwd(), 'dist');
  const publicImagesDir = path.resolve(process.cwd(), 'public', 'images');

  // Dynamic SEO endpoints — ALWAYS emit official HTTPS production domain URLs (never localhost/preview)
  app.get('/robots.txt', (req, res) => {
    const robotsTxt = generateRobotsTxt({ req, isProduction, activePort: port });
    res
      .status(200)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .setHeader('Cache-Control', isProduction ? 'public, max-age=3600' : 'no-cache')
      .send(robotsTxt);
  });

  app.get('/sitemap.xml', (req, res) => {
    const sitemapXml = generateSitemapXml({ req, isProduction, activePort: port });
    res
      .status(200)
      .setHeader('Content-Type', 'application/xml; charset=utf-8')
      .setHeader('Cache-Control', isProduction ? 'public, max-age=3600' : 'no-cache')
      .send(sitemapXml);
  });

  // Always serve static images directly (supports both /images/* and legacy /src/assets/images/* in dev & prod),
  // while letting Vite handle ES module asset imports (?import, ?url, ?raw, ?inline, ?worker) in development.
  if (fs.existsSync(publicImagesDir)) {
    const staticImagesMiddleware = express.static(publicImagesDir, { maxAge: isProduction ? '7d' : 0 });
    const serveStaticImageIfNotViteModule: express.RequestHandler = (req, res, next) => {
      if (
        !isProduction &&
        ('import' in req.query ||
          'url' in req.query ||
          'raw' in req.query ||
          'inline' in req.query ||
          'worker' in req.query ||
          'sharedworker' in req.query)
      ) {
        return next();
      }
      return staticImagesMiddleware(req, res, next);
    };
    app.use('/images', serveStaticImageIfNotViteModule);
    app.use('/src/assets/images', serveStaticImageIfNotViteModule);
  }

  // Canonical 301 Redirect Middleware for known public URL aliases, trailing slashes, and mixed-case paths
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    const redirectTarget = resolveCanonicalRedirectTarget(req.path);
    if (redirectTarget) {
      const queryIndex = req.originalUrl.indexOf('?');
      const querySuffix = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : '';
      res.redirect(301, `${redirectTarget}${querySuffix}`);
      return;
    }
    next();
  });

  if (!isProduction || !fs.existsSync(distDir)) {
    // Development mode: Mount Vite middleware and attach HMR to the same Express HTTP server
    // so Vite never opens a separate unproxied WebSocket port (e.g., 24678).
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        watch: disableHmr ? null : {},
        allowedHosts: true as const,
      },
      appType: 'spa',
    });

    // Server-side HTML SEO metadata injection for ALL public & private page routes (dev mode)
    app.use(async (req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || !isHtmlPageRoute(req.path)) {
        return next();
      }
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const { html: seoHtml, seo } = injectSiteSeoHtml(transformed, req.path, {
          req,
          isProduction: false,
          activePort: port,
        });
        if (!seo.indexable) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        }
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(seoHtml);
      } catch (err) {
        if (err instanceof Error) {
          vite.ssrFixStacktrace(err);
        }
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    // Production mode: Serve built static assets
    app.use(express.static(distDir, { index: false }));
    const prodIndexPath = path.join(distDir, 'index.html');
    const prodIndexHtml = fs.existsSync(prodIndexPath) ? fs.readFileSync(prodIndexPath, 'utf-8') : null;

    app.get('*', (req, res) => {
      if (prodIndexHtml) {
        const { html: seoHtml, seo } = injectSiteSeoHtml(prodIndexHtml, req.path, {
          req,
          isProduction: true,
          activePort: port,
        });
        if (!seo.indexable) {
          res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        }
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(seoHtml);
        return;
      }
      res.sendFile(prodIndexPath);
    });
  }

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    console.error(
      `[Server Error] Failed to bind http://${host}:${port} (${err.code || 'UNKNOWN'}): ${err.message}`
    );
    process.exit(1);
  });

  httpServer.listen(port, host, () => {
    console.log(`[Server] Full-stack server running on http://${host}:${port}`);
    console.log(`[Server] Admin login available at http://${host}:${port}/admin/login`);
    const smtpStatus = smtpEmailService.getConfigStatus();
    if (smtpStatus.configured) {
      console.log(
        `[EmailSMTP] Centralized Gmail SMTP configured (host=${smtpStatus.host}, port=${smtpStatus.port}, secure=${smtpStatus.secure}). Running non-blocking verification...`
      );
      void smtpEmailService.verifyConnection().catch(() => {
        // Safe structured failure already logged inside verifyConnection
      });
    } else {
      console.warn(
        `[EmailSMTP] Gmail SMTP is not yet configured. Missing server secret(s): ${smtpStatus.missingEnvVars.join(', ')}. Configure them in AI Studio Server Secrets to enable live email delivery.`
      );
    }
  });
}

startServer().catch((err) => {
  console.error('[Server Error] Failed to start server:', err);
  process.exit(1);
});
