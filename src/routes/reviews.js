const router = require('express').Router();
const db     = require('../database/db');
const { auth } = require('../middleware/auth');

// GET /api/reviews/anime/:id
router.get('/anime/:id', (req, res) => {
  const rows = db.prepare(`
    SELECT r.*, u.name as user_name, u.avatar as user_avatar
    FROM reviews r JOIN users u ON r.user_id = u.id
    WHERE r.anime_id = ? ORDER BY r.likes DESC, r.created_at DESC
  `).all(req.params.id);
  res.json(rows);
});

// POST /api/reviews/anime/:id
router.post('/anime/:id', auth, (req, res) => {
  const { body, score } = req.body;
  if (!body) return res.status(400).json({ message: 'Izoh matni kerak' });

  try {
    const result = db.prepare(
      'INSERT INTO reviews (user_id, anime_id, body, score) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, Number(req.params.id), body, score || null);
    res.status(201).json({ id: result.lastInsertRowid, message: 'Izoh qo\'shildi' });
  } catch {
    res.status(409).json({ message: 'Siz allaqachon izoh yozdingiz' });
  }
});

// DELETE /api/reviews/:id
router.delete('/:id', auth, (req, res) => {
  const row = db.prepare('SELECT user_id FROM reviews WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ message: 'Topilmadi' });
  if (row.user_id !== req.user.id && req.user.role !== 'admin')
    return res.status(403).json({ message: 'Ruxsat yo\'q' });
  db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
  res.json({ message: 'O\'chirildi' });
});

// POST /api/reviews/:id/like
router.post('/:id/like', auth, (req, res) => {
  db.prepare('UPDATE reviews SET likes = likes + 1 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Like berildi' });
});

module.exports = router;
