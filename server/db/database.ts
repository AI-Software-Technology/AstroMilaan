/**
 * ASTRO MILAAN — Centralized MongoDB Atlas Connection Module (Mongoose)
 *
 * Single primary persistent database architecture targeting MongoDB Atlas (`astromilaan`).
 * - Reads credentials strictly from server-side environment variables (`MONGODB_URI`, `MONGODB_DB_NAME`).
 * - Never logs raw credentials or connection passwords.
 * - Never falls back to SQLite or in-memory storage if MongoDB is unavailable.
 * - Provides connection pooling, safe reconnection, readiness middleware, and graceful shutdown.
 */
import mongoose from 'mongoose';
import { Request, Response, NextFunction } from 'express';

export interface DatabaseStatus {
  connected: boolean;
  readyState: number;
  readyStateLabel: 'disconnected' | 'connected' | 'connecting' | 'disconnecting' | 'uninitialized';
  dbName: string;
  configured: boolean;
  lastError: string | null;
  connectedAt: string | null;
}

const READY_STATE_LABELS: Record<number, DatabaseStatus['readyStateLabel']> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
  99: 'uninitialized',
};

let connectionPromise: Promise<typeof mongoose> | null = null;
let lastConnectionError: string | null = null;
let lastConnectedAt: string | null = null;
let listenersAttached = false;
let reconnectTimer: ReturnType<typeof setInterval> | null = null;

/**
 * Masks credentials in any MongoDB URI string before logging or reporting errors.
 */
export function maskMongoUri(uri: string): string {
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:\/\s]+:)([^@\s]+)(@)/gi, '$1****$3');
}

/**
 * Formats MongoDB connection errors safely (masking credentials and clarifying Atlas IP allowlist TLS Alert 80).
 */
export function formatSafeMongoError(err: unknown): string {
  const raw = maskMongoUri(err instanceof Error ? err.message : String(err)).trim();
  if (/SSL alert number 80|tlsv1 alert internal error|ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR/i.test(raw)) {
    return 'MongoDB Atlas rejected the TLS handshake (SSL alert 80): this runtime IP is not allowlisted in MongoDB Atlas -> Security -> Network Access.';
  }
  return raw;
}

/**
 * Escapes untrusted user input before constructing a MongoDB $regex query to block ReDoS / injection.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Coerces a query/body value strictly to a non-empty trimmed string to prevent NoSQL operator injection.
 */
export function asCleanString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getConfiguredDbName(): string {
  return (process.env.MONGODB_DB_NAME || 'astromilaan').trim();
}

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim();
  return Boolean(uri && !uri.includes('YOUR_PASSWORD') && !uri.includes('USERNAME:PASSWORD'));
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): DatabaseStatus {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    readyStateLabel: READY_STATE_LABELS[readyState] || 'disconnected',
    dbName: mongoose.connection.db?.databaseName || getConfiguredDbName(),
    configured: isMongoConfigured(),
    lastError: lastConnectionError,
    connectedAt: lastConnectedAt,
  };
}

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    lastConnectionError = null;
    lastConnectedAt = new Date().toISOString();
    stopBackgroundReconnect();
    console.log(`[MongoDB] Connected to database "${mongoose.connection.db?.databaseName || getConfiguredDbName()}".`);
  });

  mongoose.connection.on('reconnected', () => {
    lastConnectionError = null;
    lastConnectedAt = new Date().toISOString();
    console.log('[MongoDB] Reconnected to MongoDB Atlas.');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from MongoDB Atlas.');
  });

  mongoose.connection.on('error', (err) => {
    const safeMsg = formatSafeMongoError(err);
    lastConnectionError = safeMsg;
    console.warn(`[MongoDB] Connection unavailable: ${safeMsg}`);
  });
}

let postConnectHook: (() => Promise<void>) | null = null;
let postConnectCompleted = false;
let postConnectPromise: Promise<void> | null = null;

export function registerPostConnectBootstrap(hook: () => Promise<void>): void {
  postConnectHook = hook;
}

async function runPostConnectBootstrapOnce(): Promise<void> {
  if (postConnectCompleted || !postConnectHook) return;
  if (!postConnectPromise) {
    postConnectPromise = postConnectHook()
      .then(() => {
        postConnectCompleted = true;
      })
      .finally(() => {
        postConnectPromise = null;
      });
  }
  await postConnectPromise;
}

/**
 * Connects to MongoDB Atlas once and reuses the pooled connection across all API requests.
 */
export async function connectToMongoDB(overrideUri?: string, overrideDbName?: string): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    await runPostConnectBootstrapOnce();
    return mongoose;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = (overrideUri ?? process.env.MONGODB_URI ?? '').trim();
  const dbName = (overrideDbName ?? getConfiguredDbName()).trim();

  if (!uri || uri.includes('YOUR_PASSWORD') || uri.includes('USERNAME:PASSWORD')) {
    const msg =
      'MONGODB_URI is not configured. Please set MONGODB_URI and MONGODB_DB_NAME in server environment variables or Secrets.';
    lastConnectionError = msg;
    throw new Error(msg);
  }

  attachConnectionListeners();
  mongoose.set('strictQuery', true);

  connectionPromise = mongoose
    .connect(uri, {
      dbName,
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5_000,
      socketTimeoutMS: 45_000,
      connectTimeoutMS: 5_000,
      retryWrites: true,
      w: 'majority',
    })
    .then(async (m) => {
      lastConnectionError = null;
      lastConnectedAt = new Date().toISOString();
      connectionPromise = null;
      await runPostConnectBootstrapOnce();
      return m;
    })
    .catch((err) => {
      connectionPromise = null;
      const safeMsg = formatSafeMongoError(err);
      lastConnectionError = safeMsg;
      throw new Error(`MongoDB Atlas connection failed: ${safeMsg}`);
    });

  return connectionPromise;
}

export function stopBackgroundReconnect(): void {
  if (reconnectTimer) {
    clearInterval(reconnectTimer);
    reconnectTimer = null;
  }
}

/**
 * Periodically retries MongoDB Atlas connection in the background while disconnected
 * so the server recovers automatically as soon as Atlas Network Access is updated.
 */
export function startBackgroundReconnect(intervalMs = 30_000): void {
  if (reconnectTimer || !isMongoConfigured() || isDatabaseConnected()) return;
  reconnectTimer = setInterval(() => {
    if (isDatabaseConnected()) {
      stopBackgroundReconnect();
      return;
    }
    if (connectionPromise) return;
    void connectToMongoDB().catch(() => {
      // Status remains exposed via GET /api/health without spamming logs.
    });
  }, intervalMs);
  reconnectTimer.unref?.();
}

/**
 * Cleanly closes the pooled MongoDB connection during graceful process shutdown.
 */
export async function disconnectFromMongoDB(): Promise<void> {
  stopBackgroundReconnect();
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Express middleware ensuring MongoDB Atlas is ready before servicing database-dependent endpoints.
 * Never falls back to SQLite or in-memory state.
 */
export async function requireDatabaseReady(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (isDatabaseConnected()) {
    next();
    return;
  }

  // If MONGODB_URI is configured, attempt a single safe lazy reconnect before rejecting
  if (isMongoConfigured()) {
    try {
      await connectToMongoDB();
      next();
      return;
    } catch (err) {
      const safeMsg = formatSafeMongoError(err);
      res.status(503).json({
        error: 'Database unavailable: Unable to connect to MongoDB Atlas.',
        details: safeMsg,
      });
      return;
    }
  }

  res.status(503).json({
    error: 'Database unavailable: MongoDB Atlas (MONGODB_URI) is not configured on the server.',
    details:
      lastConnectionError ||
      'Configure MONGODB_URI and MONGODB_DB_NAME=astromilaan in server environment variables and ensure Atlas Network Access allows this runtime.',
  });
}

let shutdownHooksRegistered = false;
export function registerGracefulShutdown(): void {
  if (shutdownHooksRegistered) return;
  shutdownHooksRegistered = true;

  const shutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}. Closing MongoDB Atlas connection...`);
    try {
      await disconnectFromMongoDB();
    } catch (err) {
      console.error('[MongoDB] Error during graceful shutdown:', err);
    } finally {
      process.exit(0);
    }
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}
