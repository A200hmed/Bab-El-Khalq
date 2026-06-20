const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

// Determine DB path - use env var or default to ./data/menu.db
const DB_DIR = process.env.DB_PATH
  ? path.dirname(process.env.DB_PATH)
  : path.join(__dirname, '../../data');

const DB_FILE = process.env.DB_PATH || path.join(DB_DIR, 'menu.db');

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
  logger.info(`Created database directory: ${DB_DIR}`);
}

// Create/open database
const db = new Database(DB_FILE, {
  verbose: process.env.NODE_ENV === 'development' ? logger.debug.bind(logger) : null,
});

// Enable WAL mode for better performance and concurrency
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.pragma('cache_size = -64000'); // 64MB cache
db.pragma('temp_store = MEMORY');

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT    NOT NULL UNIQUE,
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id          TEXT    PRIMARY KEY,
    name        TEXT    NOT NULL,
    description TEXT    DEFAULT '',
    price       REAL    NOT NULL,
    category    TEXT    NOT NULL,
    image       TEXT    DEFAULT '',
    available   INTEGER DEFAULT 1,
    ingredients TEXT    DEFAULT '[]',
    sort_order  INTEGER DEFAULT 0,
    created_at  TEXT    DEFAULT (datetime('now')),
    updated_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_menu_items_category  ON menu_items(category);
  CREATE INDEX IF NOT EXISTS idx_menu_items_available ON menu_items(available);
`);

logger.info(`SQLite database ready: ${DB_FILE}`);

module.exports = db;
