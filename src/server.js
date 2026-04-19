require('dotenv').config();
const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');
const path       = require('path');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Security ────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL
    ? [process.env.FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:5500', /\.railway\.app$/]
    : true, // dev da hammaga ruxsat
  credentials: true,
}));

// ─── Rate limiting ───────────────────────────────────────────
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Juda ko\'p urinish, 15 daqiqadan so\'ng qayta urining' },
}));
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
}));

// ─── Body parsing ────────────────────────────────────────────
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Static uploads ──────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ─── Routes ──────────────────────────────────────────────────
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/anime',   require('./routes/anime'));
app.use('/api/my-list', require('./routes/userAnime'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api',         require('./routes/misc'));

// ─── 404 ─────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ message: 'Yo\'l topilmadi' }));

// ─── Error handler ───────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server xatosi:', err);
  res.status(500).json({ message: 'Server ichki xatosi' });
});

// ─── JWT blacklist tozalash (kuniga bir marta) ───────────────
const db = require('./database/db');
setInterval(() => {
  db.prepare('DELETE FROM jwt_blacklist WHERE expires_at < datetime("now")').run();
}, 24 * 60 * 60 * 1000);

// ─── Start ───────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
🌸 HANAMI Backend ishga tushdi
📡 Server: http://localhost:${PORT}
🌍 Node: ${process.env.NODE_ENV || 'development'}
  `);
});
