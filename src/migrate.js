require('dotenv').config();
const db = require('./database/db');

console.log('🌸 Migratsiya boshlanmoqda...');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    password    TEXT NOT NULL,
    avatar      TEXT,
    role        TEXT DEFAULT 'user',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS anime (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    title_jp    TEXT,
    mal_id      INTEGER UNIQUE,
    synopsis    TEXT,
    img         TEXT,
    cover_img   TEXT,
    score       REAL DEFAULT 0,
    rank        INTEGER,
    popularity  INTEGER,
    episodes    INTEGER,
    status      TEXT DEFAULT 'finished',
    season      TEXT,
    year        INTEGER,
    studio      TEXT,
    type        TEXT DEFAULT 'TV',
    featured    INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS anime_genres (
    anime_id    INTEGER REFERENCES anime(id) ON DELETE CASCADE,
    genre       TEXT NOT NULL,
    PRIMARY KEY (anime_id, genre)
  );

  CREATE TABLE IF NOT EXISTS user_anime (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    anime_id    INTEGER REFERENCES anime(id) ON DELETE CASCADE,
    status      TEXT DEFAULT 'plan_to_watch',
    progress    INTEGER DEFAULT 0,
    score       REAL,
    favorite    INTEGER DEFAULT 0,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, anime_id)
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
    anime_id    INTEGER REFERENCES anime(id) ON DELETE CASCADE,
    body        TEXT NOT NULL,
    score       REAL,
    likes       INTEGER DEFAULT 0,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, anime_id)
  );

  CREATE TABLE IF NOT EXISTS subscribers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    email       TEXT UNIQUE NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS jwt_blacklist (
    token       TEXT PRIMARY KEY,
    expires_at  DATETIME NOT NULL
  );
`);

console.log('✅ Jadvallar tayyor!');
process.exit(0);
