const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { User } = require('../models');

const router = express.Router();

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0].msg });
  next();
}

function publicUser(user) {
  return { id: user.id, username: user.username, display_name: user.display_name, role: user.role, is_active: user.is_active };
}

router.post('/login', [
  body('username').trim().isLength({ min: 1 }).withMessage('Username is required'),
  body('password').isLength({ min: 1 }).withMessage('Password is required')
], validate, async (req, res, next) => {
  try {
    const user = await User.findOne({ where: { username: req.body.username.trim() } });
    if (!user || !user.is_active || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    const secret = process.env.JWT_SECRET;
    if (!secret || secret === 'change-this-secret') return res.status(500).json({ error: 'JWT_SECRET must be configured' });
    const token = jwt.sign({ sub: user.id, username: user.username, role: user.role }, secret, { expiresIn: '8h' });
    res.json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
});

router.get('/me', async (req, res, next) => {
  try {
    const auth = req.headers.authorization || '';
    if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Authentication required' });
    const secret = process.env.JWT_SECRET;
    if (!secret || secret === 'change-this-secret') return res.status(500).json({ error: 'JWT_SECRET must be configured' });
    const payload = jwt.verify(auth.slice(7), secret);
    const user = await User.findByPk(payload.sub);
    if (!user || !user.is_active) return res.status(401).json({ error: 'User is inactive or missing' });
    res.json({ user: publicUser(user) });
  } catch (err) { res.status(401).json({ error: 'Invalid or expired token' }); }
});

module.exports = router;
