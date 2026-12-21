import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DB_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, 'platform.db');

function quarantineCorruptFiles(): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(DB_DIR, 'corrupt-backups', stamp);
  fs.mkdirSync(backupDir, { recursive: true });

  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const src = `${DB_PATH}${suffix}`;
    if (fs.existsSync(src)) {
      const dst = path.join(backupDir, `platform.db${suffix}`);
      fs.renameSync(src, dst);
    }
  }
  return backupDir;
}

function tryOpenAndVerify(): DatabaseSync {
  const database = new DatabaseSync(DB_PATH);
  // Use standard rollback journal (DELETE) instead of WAL to avoid -wal/-shm desync across container restarts
  database.exec('PRAGMA journal_mode = DELETE;');
  database.exec('PRAGMA foreign_keys = ON;');

  const rows = database.prepare('PRAGMA integrity_check;').all() as { integrity_check: string }[];
  if (!rows || rows.length === 0 || rows[0].integrity_check !== 'ok') {
    database.close();
    throw new Error(`SQLite integrity check failed: ${JSON.stringify(rows)}`);
  }

  return database;
}

function openDatabase(): DatabaseSync {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  try {
    return tryOpenAndVerify();
  } catch (err) {
    // Non-destructive recovery: preserve malformed DB/WAL files in data/corrupt-backups/ before opening a clean DB
    const backupDir = quarantineCorruptFiles();
    console.warn(
      `[Database] Detected malformed SQLite image (${err instanceof Error ? err.message : String(err)}). Quarantined original files to ${backupDir} and initialized a clean database.`
    );
    return tryOpenAndVerify();
  }
}

export let db = openDatabase();

export function initDatabase() {
  const schemaPath = path.resolve(process.cwd(), 'server', 'db', 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    db.exec(schemaSql);
  }
}

// Run schema initialization on load
initDatabase();
