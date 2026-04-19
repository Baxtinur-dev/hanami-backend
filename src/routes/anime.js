const router = require('express').Router();
const db     = require('../database/db');
const { auth, adminOnly, optionalAuth } = require('../middleware/auth');

function getGenres(animeId) {
  return db.prepare('SELECT genre FROM anime_genres WHERE anime_id = ?')
    .all(animeId).map(r => r.genre);
}

function formatAnime(row) {
  if (!row) return null;
  return { ...row, genres: getGenres(row.id), featured: !!row.featured };
}

// GET /api/anime - barchasi (filter, sort, pagination)
router.get('/', (req, res) => {
  const { genre, status, season, year, sort = 'rank', order = 'ASC', q, page = 1, limit = 20 } = req.query;
  let sql = 'SELECT DISTINCT a.* FROM anime a';
  const params = [];

  if (genre) {
    sql += ' JOIN anime_genres ag ON a.id = ag.anime_id AND ag.genre = ?';
    params.push(genre);
  }

  const where = [];
  if (status)  { where.push('a.status = ?');  params.push(status); }
  if (season)  { where.push('a.season = ?');  params.push(season); }
  if (year)    { where.push('a.year = ?');    params.push(Number(year)); }
  if (q)       { where.push('a.title LIKE ?'); params.push(`%${q}%`); }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');

  const allowed = ['rank','score','popularity','year','title','created_at'];
  const col = allowed.includes(sort) ? sort : 'rank';
  const dir = order === 'DESC' ? 'DESC' : 'ASC';
  sql += ` ORDER BY a.${col} IS NULL, a.${col} ${dir}`;

  const offset = (Number(page) - 1) * Number(limit);
  sql += ` LIMIT ? OFFSET ?`;
  params.push(Number(limit), offset);

  const rows = db.prepare(sql).all(...params).map(formatAnime);
  res.json(rows);
});

// GET /api/anime/search
router.get('/search', (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  const rows = db.prepare('SELECT * FROM anime WHERE title LIKE ? OR title_jp LIKE ? LIMIT 20')
    .all(`%${q}%`, `%${q}%`).map(formatAnime);
  res.json(rows);
});

// GET /api/anime/featured
router.get('/featured', (req, res) => {
  const rows = db.prepare('SELECT * FROM anime WHERE featured = 1 ORDER BY score DESC LIMIT 10')
    .all().map(formatAnime);
  res.json(rows);
});

// GET /api/anime/top
router.get('/top', (req, res) => {
  const rows = db.prepare('SELECT * FROM anime ORDER BY score DESC LIMIT 20')
    .all().map(formatAnime);
  res.json(rows);
});

// GET /api/anime/seasonal
router.get('/seasonal', (req, res) => {
  const now    = new Date();
  const month  = now.getMonth() + 1;
  const year   = now.getFullYear();
  const season = month <= 3 ? 'winter' : month <= 6 ? 'spring' : month <= 9 ? 'summer' : 'fall';
  const rows   = db.prepare('SELECT * FROM anime WHERE season = ? AND year = ? ORDER BY score DESC')
    .all(season, year).map(formatAnime);
  res.json(rows);
});

// GET /api/anime/:id
router.get('/:id', optionalAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM anime WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ message: 'Anime topilmadi' });
  res.json(formatAnime(row));
});

// POST /api/anime (admin)
router.post('/', auth, adminOnly, (req, res) => {
  const { title, title_jp, mal_id, synopsis, img, score, rank, episodes, status, season, year, studio, type, featured, genres } = req.body;
  const result = db.prepare(`
    INSERT INTO anime (title, title_jp, mal_id, synopsis, img, score, rank, episodes, status, season, year, studio, type, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, title_jp, mal_id, synopsis, img, score, rank, episodes, status, season, year, studio, type, featured ? 1 : 0);

  const id = result.lastInsertRowid;
  if (Array.isArray(genres)) {
    const ins = db.prepare('INSERT OR IGNORE INTO anime_genres (anime_id, genre) VALUES (?, ?)');
    genres.forEach(g => ins.run(id, g));
  }
  res.status(201).json({ id, message: 'Qo\'shildi' });
});

// PATCH /api/anime/:id (admin)
router.patch('/:id', auth, adminOnly, (req, res) => {
  const { title, synopsis, img, score, featured, genres } = req.body;
  db.prepare(`UPDATE anime SET title=COALESCE(?,title), synopsis=COALESCE(?,synopsis),
    img=COALESCE(?,img), score=COALESCE(?,score), featured=COALESCE(?,featured) WHERE id=?`)
    .run(title||null, synopsis||null, img||null, score||null, featured!=null?+featured:null, req.params.id);
  if (Array.isArray(genres)) {
    db.prepare('DELETE FROM anime_genres WHERE anime_id = ?').run(req.params.id);
    genres.forEach(g => db.prepare('INSERT OR IGNORE INTO anime_genres VALUES(?,?)').run(req.params.id, g));
  }
  res.json({ message: 'Yangilandi' });
});

// POST /api/anime/sync/jikan/:malId (admin) - MyAnimeList dan sinxronizatsiya
router.post('/sync/jikan/:malId', auth, adminOnly, async (req, res) => {
  try {
    const r    = await fetch(`https://api.jikan.moe/v4/anime/${req.params.malId}`);
    const data = await r.json();
    const a    = data.data;
    if (!a) return res.status(404).json({ message: 'MAL da topilmadi' });

    const existing = db.prepare('SELECT id FROM anime WHERE mal_id = ?').get(a.mal_id);
    const payload  = {
      title: a.title_english || a.title,
      title_jp: a.title,
      synopsis: a.synopsis,
      img: a.images?.jpg?.large_image_url,
      score: a.score,
      rank: a.rank,
      popularity: a.popularity,
      episodes: a.episodes,
      status: a.status?.toLowerCase().includes('airing') ? 'airing' : 'finished',
      season: a.season,
      year: a.year,
      studio: a.studios?.[0]?.name,
      type: a.type,
    };

    let animeId;
    if (existing) {
      db.prepare(`UPDATE anime SET title=?,title_jp=?,synopsis=?,img=?,score=?,rank=?,popularity=?,
        episodes=?,status=?,season=?,year=?,studio=?,type=? WHERE mal_id=?`)
        .run(...Object.values(payload), a.mal_id);
      animeId = existing.id;
    } else {
      const result = db.prepare(`INSERT INTO anime (title,title_jp,mal_id,synopsis,img,score,rank,popularity,episodes,status,season,year,studio,type) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(payload.title,payload.title_jp,a.mal_id,payload.synopsis,payload.img,payload.score,payload.rank,payload.popularity,payload.episodes,payload.status,payload.season,payload.year,payload.studio,payload.type);
      animeId = result.lastInsertRowid;
    }

    if (a.genres?.length) {
      db.prepare('DELETE FROM anime_genres WHERE anime_id = ?').run(animeId);
      a.genres.forEach(g => db.prepare('INSERT OR IGNORE INTO anime_genres VALUES(?,?)').run(animeId, g.name));
    }

    res.json({ message: 'Sinxronlashtirildi', id: animeId });
  } catch (e) {
    res.status(500).json({ message: 'Jikan API xatosi: ' + e.message });
  }
});

module.exports = router;
