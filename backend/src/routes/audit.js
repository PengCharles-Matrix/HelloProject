const router = require('express').Router();
const { AuditLog } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const where = {};
    if (req.query.entity) where.entity = req.query.entity;
    if (req.query.action) where.action = req.query.action;
    const rows = await AuditLog.findAll({ where, order: [['created_at', 'DESC']], limit: Math.min(Number(req.query.limit) || 100, 500) });
    res.json(rows);
  } catch (e) { next(e); }
});

module.exports = router;
