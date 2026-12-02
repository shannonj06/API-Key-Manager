
import Database from 'better-sqlite3';
import {fileURLToPath} from 'url';

// DB_PATH lets the tests use a throwaway database instead of the real one
const dbPath = process.env.DB_PATH || fileURLToPath(new URL('./database.db', import.meta.url));
const db = new Database(dbPath);

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    key_hash TEXT NOT NULL UNIQUE,
    key_prefix TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    revoked_at TEXT DEFAULT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

export default db;
