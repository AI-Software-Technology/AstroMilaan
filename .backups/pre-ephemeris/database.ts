import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DB_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, 'platform.db');

function removeCorruptedDbFiles() {
  try {
    if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);
    if (fs.existsSync(`${DB_PATH}-wal`)) fs.unlinkSync(`${DB_PATH}-wal`);
    if (fs.existsSync(`${DB_PATH}-shm`)) fs.unlinkSync(`${DB_PATH}-shm`);
  } catch (err) {
    console.warn('[Database] Could not remove old db files:', err);
  }
}

function openDatabase(): DatabaseSync {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    const database = new DatabaseSync(DB_PATH);
    database.exec('PRAGMA journal_mode = WAL;');
    database.exec('PRAGMA foreign_keys = ON;');
    
    // Explicitly verify integrity check
    const rows = database.prepare('PRAGMA integrity_check;').all() as { integrity_check: string }[];
    if (!rows || rows.length === 0 || rows[0].integrity_check !== 'ok') {
      throw new Error(`Database integrity check failed: ${JSON.stringify(rows)}`);
    }

    return database;
  } catch (err) {
    console.warn('[Database] Corrupted or invalid database detected. Recreating fresh database:', err);
    removeCorruptedDbFiles();
    const freshDb = new DatabaseSync(DB_PATH);
    freshDb.exec('PRAGMA journal_mode = WAL;');
    freshDb.exec('PRAGMA foreign_keys = ON;');
    return freshDb;
  }
}

export let db = openDatabase();

export function initDatabase() {
  try {
    const schemaPath = path.resolve(process.cwd(), 'server', 'db', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      db.exec(schemaSql);
    }
  } catch (err) {
    console.warn('[Database] Schema init error, resetting database:', err);
    try {
      db.close();
    } catch {}
    removeCorruptedDbFiles();
    db = new DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');
    const schemaPath = path.resolve(process.cwd(), 'server', 'db', 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      db.exec(schemaSql);
    }
  }
}

// Run schema initialization on load
initDatabase();
