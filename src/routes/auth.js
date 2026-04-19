const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../database/db');
const { auth, SECRET } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ message: 'Barcha maydonlar to\'ldirilishi shart' });
  if (password.length < 6)
    return res.status(400).json({ message: 'Parol kamida 6 belgi bo\'lishi kerak' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ message: 'Bu email allaqachon ro\'yxatdan o\'tgan' });

  const hash = bcrypt.hashSync(password, 12);
  const result = db.prepare(
    'INSERT INTO users (name, email, password) VALUES (?, ?, ?)'
  ).run(name, email, hash);

  const user  = { id: result.lastInsertRowid, name, email, role: 'user' };
  const token = jwt.sign(user, SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email va parol kerak' });

  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row || !bcrypt.compareSync(password, row.password))
    return res.status(401).json({ message: 'Email yoki parol noto\'g\'ri' });

  const user  = { id: row.id, name: row.name, email: row.email, role: row.role };
  const token = jwt.sign(user, SECRET, { expiresIn: '7d' });
  res.json({ token, user });
});

// POST /api/auth/logout
router.post('/logout', auth, (req, res) => {
  // Token ni blacklist ga qo'shamiz
  db.prepare(
    'INSERT OR IGNORE INTO jwt_blacklist (token, expires_at) VALUES (?, datetime("now", "+7 days"))'
  ).run(req.token);
  res.json({ message: 'Chiqildi' });
});

// GET /api/auth/me
router.get('/me', auth, (req, res) => {
  const row = db.prepare('SELECT id, name, email, avatar, role, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ message: 'Foydalanuvchi topilmadi' });
  res.json(row);
});

// PATCH /api/auth/me
router.patch('/me', auth, (req, res) => {
  const { name, avatar } = req.body;
  db.prepare('UPDATE users SET name = COALESCE(?, name), avatar = COALESCE(?, avatar) WHERE id = ?')
    .run(name || null, avatar || null, req.user.id);
  res.json({ message: 'Profil yangilandi' });
});

// PATCH /api/auth/me/password
router.patch('/me/password', auth, (req, res) => {
  const { current, newPassword } = req.body;
  const row = db.prepare('SELECT password FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(current, row.password))
    return res.status(401).json({ message: 'Hozirgi parol noto\'g\'ri' });
  const hash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, req.user.id);
  res.json({ message: 'Parol yangilandi' });
});

module.exports = router;
