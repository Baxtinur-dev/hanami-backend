const router = require('express').Router();
const db     = require('../database/db');
const { auth } = require('../middleware/auth');

// GET /api/my-list
router.get('/', auth, (req, res) => {
  const { status } = req.query;
  let sql = `
    SELECT ua.*, a.title, a.img, a.score as anime_score, a.episodes,
           GROUP_CONCAT(ag.genre) as genres
    FROM user_anime ua
    JOIN anime a ON ua.anime_id = a.id
    LEFT JOIN anime_genres ag ON a.id = ag.anime_id
    WHERE ua.user_id = ?
  `;
  const params = [req.user.id];
  if (status) { sql += ' AND ua.status = ?'; params.push(status); }
  sql += ' GROUP BY ua.id ORDER BY ua.updated_at DESC';

  const rows = db.prepare(sql).all(...params).map(r => ({
    ...r,
    genres: r.genres ? r.genres.split(',') : [],
    favorite: !!r.favorite,
  }));
  res.json(rows);
});

// GET /api/my-list/stats/me
router.get('/stats/me', auth, (req, res) => {
  const stats = db.prepare(`
    SELECT status, COUNT(*) as count, SUM(progress) as total_episodes, AVG(score) as avg_score
    FROM user_anime WHERE user_id = ? GROUP BY status
  `).all(req.user.id);
  const favCount = db.prepare('SELECT COUNT(*) as c FROM user_anime WHERE user_id = ? AND favorite = 1').get(req.user.id);
  res.json({ stats, favorites: favCount.c });
});

// PUT /api/my-list/:animeId - qo'shish yoki yangilash
router.put('/:animeId', auth, (req, res) => {
  const { status, progress, score, favorite } = req.body;
  const animeId = Number(req.params.animeId);

  db.prepare(`
    INSERT INTO user_anime (user_id, anime_id, status, progress, score, favorite, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id, anime_id) DO UPDATE SET
      status   = COALESCE(excluded.status,   status),
      progress = COALESCE(excluded.progress, progress),
      score    = COALESCE(excluded.score,    score),
      favorite = COALESCE(excluded.favorite, favorite),
      updated_at = CURRENT_TIMESTAMP
  `).run(req.user.id, animeId, status||'plan_to_watch', progress||0, score||null, favorite!=null?+favorite:0);

  res.json({ message: 'Saqlandi' });
});

// DELETE /api/my-list/:animeId
router.delete('/:animeId', auth, (req, res) => {
  db.prepare('DELETE FROM user_anime WHERE user_id = ? AND anime_id = ?')
    .run(req.user.id, Number(req.params.animeId));
  res.json({ message: 'O\'chirildi' });
});

module.exports = router;
