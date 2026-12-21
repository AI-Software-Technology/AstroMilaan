/**
 * ASTRO MILAAN — Server & Network Diagnostic Script
 *
 * Inspects runtime environment variables (CANONICAL_SITE_URL, PORT, MONGODB_URI masked),
 * verifies Express can bind to 0.0.0.0, and performs live connectivity tests against
 * the assigned application port (and Nginx preview proxy if present).
 *
 * Usage: npx tsx scripts/diagnose-server.ts
 */

import express from 'express';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { loadServerEnv } from '../server/config/loadEnv';
import { maskMongoUri } from '../server/db/database';

interface HttpProbeResult {
  url: string;
  reachable: boolean;
  statusCode: number | null;
  latencyMs: number;
  contentType: string | null;
  error?: string;
}

function parseValidPort(value?: string | number | null): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : null;
}

function resolveAssignedAppPort(env: NodeJS.ProcessEnv): {
  assignedPort: number;
  reason: string;
} {
  const isProduction = env.NODE_ENV === 'production';
  const devPort = parseValidPort(env.DEV_PORT);
  const defaultAppPort = parseValidPort(env.DEFAULT_APP_PORT);
  const nginxPort = parseValidPort(env.NGINX_PORT);
  const envPort = parseValidPort(env.PORT);

  if (isProduction) {
    const port = envPort ?? defaultAppPort ?? 3000;
    return { assignedPort: port, reason: 'production PORT fallback' };
  }
  if (devPort !== null) {
    return { assignedPort: devPort, reason: 'explicit DEV_PORT' };
  }
  if (nginxPort !== null && envPort === nginxPort) {
    const port = defaultAppPort ?? 3000;
    return {
      assignedPort: port,
      reason: `PORT=${envPort} matches NGINX_PORT=${nginxPort}; routed to DEFAULT_APP_PORT=${port}`,
    };
  }
  const port = envPort ?? defaultAppPort ?? 3000;
  return { assignedPort: port, reason: envPort ? 'process.env.PORT' : 'default port 3000' };
}

function probeHttp(url: string, timeoutMs = 4000): Promise<HttpProbeResult> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume(); // Drain response body cleanly
      resolve({
        url,
        reachable: true,
        statusCode: res.statusCode ?? null,
        latencyMs: Date.now() - startedAt,
        contentType: typeof res.headers['content-type'] === 'string' ? res.headers['content-type'] : null,
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });

    req.on('error', (err: NodeJS.ErrnoException) => {
      resolve({
        url,
        reachable: false,
        statusCode: null,
        latencyMs: Date.now() - startedAt,
        contentType: null,
        error: `${err.code || 'ERROR'}: ${err.message}`,
      });
    });
  });
}

async function verifyExpressZeroHostBinding(testPort: number): Promise<{
  success: boolean;
  boundHost: string | null;
  boundPort: number | null;
  probe?: HttpProbeResult;
  error?: string;
}> {
  const app = express();
  app.get('/__diag_ping', (_req, res) => {
    res.status(200).json({ ok: true, host: '0.0.0.0' });
  });

  const server = http.createServer(app);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: {
      success: boolean;
      boundHost: string | null;
      boundPort: number | null;
      probe?: HttpProbeResult;
      error?: string;
    }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    server.once('error', (err: NodeJS.ErrnoException) => {
      finish({
        success: false,
        boundHost: null,
        boundPort: null,
        error: `${err.code || 'BIND_ERROR'}: ${err.message}`,
      });
    });

    server.listen(testPort, '0.0.0.0', async () => {
      const addr = server.address() as AddressInfo | null;
      const boundHost = addr?.address ?? null;
      const boundPort = addr?.port ?? null;

      let probe: HttpProbeResult | undefined;
      if (boundPort) {
        probe = await probeHttp(`http://127.0.0.1:${boundPort}/__diag_ping`);
      }

      server.close(() => {
        finish({
          success: Boolean(boundHost === '0.0.0.0' && boundPort && probe?.reachable && probe.statusCode === 200),
          boundHost,
          boundPort,
          probe,
        });
      });
    });
  });
}

async function main() {
  const envLoad = loadServerEnv();
  const { assignedPort, reason } = resolveAssignedAppPort(process.env);
  const resolvedHost = (process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';

  console.log('============================================================');
  console.log('ASTRO MILAAN — SERVER DIAGNOSTICS REPORT');
  console.log('============================================================');

  // 1. Environment Variables Audit
  const rawMongoUri = process.env.MONGODB_URI?.trim() || '';
  const hasRealMongo =
    Boolean(rawMongoUri) &&
    !rawMongoUri.includes('YOUR_PASSWORD') &&
    !rawMongoUri.includes('USERNAME:PASSWORD');

  console.log('\n[1] Environment Variables:');
  console.log(`  - NODE_ENV            : ${process.env.NODE_ENV || '(unset, defaults to development)'}`);
  console.log(`  - Loaded .env files   : ${envLoad.loadedFiles.length ? envLoad.loadedFiles.join(', ') : '(none)'}`);
  console.log(`  - CANONICAL_SITE_URL  : ${process.env.CANONICAL_SITE_URL || '(unset)'}`);
  console.log(`  - VITE_CANONICAL_URL  : ${process.env.VITE_CANONICAL_SITE_URL || '(unset)'}`);
  console.log(`  - PORT (raw env)      : ${process.env.PORT || '(unset)'}`);
  console.log(`  - NGINX_PORT          : ${process.env.NGINX_PORT || '(unset)'}`);
  console.log(`  - DEFAULT_APP_PORT    : ${process.env.DEFAULT_APP_PORT || '(unset)'}`);
  console.log(`  - HOST                : ${process.env.HOST || '(unset, defaults to 0.0.0.0)'}`);
  console.log(`  - Assigned App Bind   : http://${resolvedHost}:${assignedPort} (${reason})`);
  console.log(
    `  - MONGODB_URI         : ${
      rawMongoUri
        ? `${maskMongoUri(rawMongoUri)} (${hasRealMongo ? 'configured' : 'placeholder'})`
        : '(not set)'
    }`
  );
  console.log(`  - MONGODB_DB_NAME     : ${process.env.MONGODB_DB_NAME || 'astromilaan (default)'}`);

  // 2. Verify Express can bind to 0.0.0.0 (ephemeral port test)
  console.log('\n[2] Express 0.0.0.0 Binding Verification:');
  const bindTest = await verifyExpressZeroHostBinding(0);
  if (bindTest.success) {
    console.log(
      `  - PASS: Express bound to ${bindTest.boundHost}:${bindTest.boundPort} and responded HTTP ${bindTest.probe?.statusCode} in ${bindTest.probe?.latencyMs}ms.`
    );
  } else {
    console.log(`  - FAIL: Express could not bind/respond on 0.0.0.0 (${bindTest.error || bindTest.probe?.error || 'unknown error'}).`);
  }

  // 3. Connectivity Test to Assigned Port
  console.log(`\n[3] Connectivity Test on Assigned Port (${assignedPort}):`);
  const rootProbe = await probeHttp(`http://127.0.0.1:${assignedPort}/`);
  const healthProbe = await probeHttp(`http://127.0.0.1:${assignedPort}/api/health`);

  for (const probe of [rootProbe, healthProbe]) {
    if (probe.reachable) {
      console.log(
        `  - PASS: ${probe.url} -> HTTP ${probe.statusCode} (${probe.latencyMs}ms, ${probe.contentType || 'no content-type'})`
      );
    } else {
      console.log(`  - FAIL: ${probe.url} -> ${probe.error}`);
    }
  }

  // If nothing is listening on the assigned port, verify direct Express bind on 0.0.0.0:<assignedPort>
  if (!rootProbe.reachable) {
    console.log(`  - No active listener detected on port ${assignedPort}; testing direct Express bind to 0.0.0.0:${assignedPort}...`);
    const directBind = await verifyExpressZeroHostBinding(assignedPort);
    if (directBind.success) {
      console.log(
        `  - PASS: Express directly bound to ${directBind.boundHost}:${directBind.boundPort} and responded HTTP ${directBind.probe?.statusCode}.`
      );
    } else {
      console.log(`  - FAIL: Direct bind to 0.0.0.0:${assignedPort} failed (${directBind.error || 'unknown error'}).`);
    }
  }

  // 4. Optional Preview Proxy Check (when NGINX_PORT is active)
  const nginxPort = parseValidPort(process.env.NGINX_PORT);
  if (nginxPort && nginxPort !== assignedPort) {
    console.log(`\n[4] Reverse Proxy Connectivity Check (Nginx port ${nginxPort}):`);
    const proxyProbe = await probeHttp(`http://127.0.0.1:${nginxPort}/`);
    if (proxyProbe.reachable) {
      console.log(
        `  - PASS: ${proxyProbe.url} -> HTTP ${proxyProbe.statusCode} (${proxyProbe.latencyMs}ms, ${proxyProbe.contentType || 'no content-type'})`
      );
    } else {
      console.log(`  - FAIL: ${proxyProbe.url} -> ${proxyProbe.error}`);
    }
  }

  console.log('\n============================================================');
  const allCorePassed = bindTest.success && rootProbe.reachable && healthProbe.reachable;
  console.log(`OVERALL STATUS: ${allCorePassed ? 'HEALTHY' : 'ATTENTION REQUIRED'}`);
  console.log('============================================================');

  if (!bindTest.success) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[Diagnose Error]', err);
  process.exit(1);
});
