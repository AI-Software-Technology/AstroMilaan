/**
 * ASTRO MILAAN — Environment-Aware Server `.env` Loader
 *
 * Loads environment variables in Vite-compatible precedence order WITHOUT overriding
 * variables already injected by the OS, CLI, or cloud Secrets manager:
 *   1. `.env.<mode>.local`  (gitignored local secrets/overrides for this mode)
 *   2. `.env.local`         (gitignored local secrets/overrides)
 *   3. `.env.<mode>`        (`.env.development` in dev, `.env.production` in prod)
 *   4. `.env`               (shared gitignored defaults if present)
 *
 * Keeps local development (`http://localhost:3000`) and production (`https://astromilaan.com`)
 * cleanly separated without overwriting production values with localhost.
 */

import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

export function loadServerEnv(cwd: string = process.cwd()): {
  mode: 'production' | 'development';
  loadedFiles: string[];
} {
  const mode: 'production' | 'development' =
    process.env.NODE_ENV === 'production' ? 'production' : 'development';

  // Capture MongoDB URI strictly from runtime/platform Server Secrets before reading any local .env files.
  const secretMongoUri = process.env.MONGODB_URI;
  const hadSecretMongoUri = Object.prototype.hasOwnProperty.call(process.env, 'MONGODB_URI');

  const candidates = [
    `.env.${mode}.local`,
    '.env.local',
    `.env.${mode}`,
    '.env',
  ];

  const loadedFiles: string[] = [];

  for (const filename of candidates) {
    const filePath = path.resolve(cwd, filename);
    if (fs.existsSync(filePath)) {
      dotenv.config({ path: filePath, override: false });
      loadedFiles.push(filename);
    }
  }

  // Strictly prevent local .env files from acting as a fallback for MONGODB_URI.
  if (hadSecretMongoUri) {
    process.env.MONGODB_URI = secretMongoUri;
  } else {
    delete process.env.MONGODB_URI;
  }

  return { mode, loadedFiles };
}
