const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || './database/hanami.db';
const fullPath = path.resolve(dbPath);

const db = new Database(fullPath);

// Performance tuning
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

module.exports = db;
