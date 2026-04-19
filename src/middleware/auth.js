const jwt = require('jsonwebtoken');
const db  = require('../database/db');

const SECRET = process.env.JWT_SECRET || 'dev_secret_change_in_production';

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Token kerak' });

  // Blacklist tekshiruv
  const blacklisted = db.prepare('SELECT 1 FROM jwt_blacklist WHERE token = ?').get(token);
  if (blacklisted) return res.status(401).json({ message: 'Token yaroqsiz' });

  try {
    req.user = jwt.verify(token, SECRET);
    req.token = token;
    next();
  } catch {
    res.status(401).json({ message: 'Token xato yoki muddati o\'tgan' });
  }
}

function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try { req.user = jwt.verify(token, SECRET); } catch {}
  }
  next();
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin huquqi kerak' });
  next();
}

module.exports = { auth, optionalAuth, adminOnly, SECRET };
