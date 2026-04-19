const router = require('express').Router();
const db     = require('../database/db');
const { auth, adminOnly } = require('../middleware/auth');

// POST /api/subscribe
router.post('/subscribe', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Email kerak' });
  try {
    db.prepare('INSERT INTO subscribers (email) VALUES (?)').run(email);
    res.json({ message: 'Obunaga qo\'shildingiz!' });
  } catch {
    res.status(409).json({ message: 'Bu email allaqachon obunachi' });
  }
});

// GET /api/genres
router.get('/genres', (req, res) => {
  const rows = db.prepare(`
    SELECT genre, COUNT(*) as count FROM anime_genres GROUP BY genre ORDER BY count DESC
  `).all();
  res.json(rows);
});

// GET /api/health
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    time: new Date().toISOString(),
    db: 'connected',
  });
});

// GET /api/admin/stats
router.get('/admin/stats', auth, adminOnly, (req, res) => {
  const anime      = db.prepare('SELECT COUNT(*) as c FROM anime').get().c;
  const users      = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const reviews    = db.prepare('SELECT COUNT(*) as c FROM reviews').get().c;
  const subscribers= db.prepare('SELECT COUNT(*) as c FROM subscribers').get().c;
  const userAnime  = db.prepare('SELECT COUNT(*) as c FROM user_anime').get().c;
  res.json({ anime, users, reviews, subscribers, userAnime });
});

module.exports = router;
