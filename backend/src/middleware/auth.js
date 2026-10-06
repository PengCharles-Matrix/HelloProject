const jwt = require('jsonwebtoken');
const { User } = require('../models');

async function authenticate(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' });
    const secret = process.env.JWT_SECRET;
    if (!secret || secret === 'change-this-secret') return res.status(500).json({ error: 'JWT_SECRET must be configured' });
    const payload = jwt.verify(auth.slice(7), secret);
    const user = await User.findByPk(payload.sub);
    if (!user || !user.is_active) return res.status(401).json({ error: 'User is inactive or missing' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
    next();
  };
}

module.exports = { authenticate, requireRole };
