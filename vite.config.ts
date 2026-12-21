import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

function parseValidPort(value?: string): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : null;
}

function resolveViteBindConfig(): {host: string; port: number} {
  const host = (process.env.HOST || '0.0.0.0').trim() || '0.0.0.0';
  const devPort = parseValidPort(process.env.DEV_PORT);
  const defaultAppPort = parseValidPort(process.env.DEFAULT_APP_PORT);
  const nginxPort = parseValidPort(process.env.NGINX_PORT);
  const envPort = parseValidPort(process.env.PORT);

  let port: number;
  if (devPort !== null) {
    port = devPort;
  } else if (nginxPort !== null && envPort === nginxPort) {
    port = defaultAppPort ?? 3000;
  } else {
    port = envPort ?? defaultAppPort ?? 3000;
  }

  return {host, port};
}

export default defineConfig(() => {
  const {host, port} = resolveViteBindConfig();

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'astromilaan-log-server-binding',
        configureServer(server) {
          const resolvedHost = server.config.server.host ?? host;
          const resolvedPort = server.config.server.port ?? port;
          const matchesRequirement = resolvedHost === '0.0.0.0';
          console.log(
            `[Vite] Startup server binding resolved: host=${String(resolvedHost)}, port=${resolvedPort} (0.0.0.0 binding ${matchesRequirement ? 'CONFIRMED' : 'MISMATCH'})`
          );
        },
        configurePreviewServer(server) {
          const resolvedHost = server.config.preview.host ?? host;
          const resolvedPort = server.config.preview.port ?? port;
          const matchesRequirement = resolvedHost === '0.0.0.0';
          console.log(
            `[Vite] Startup preview binding resolved: host=${String(resolvedHost)}, port=${resolvedPort} (0.0.0.0 binding ${matchesRequirement ? 'CONFIRMED' : 'MISMATCH'})`
          );
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || '.', '.'),
      },
    },
    server: {
      port,
      host,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      sourcemap: false,
    },
    preview: {
      port,
      host,
      allowedHosts: true as const,
    },
  };
});
