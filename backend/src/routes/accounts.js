const router = require('express').Router();
const { Op } = require('sequelize');
const { Account, JournalEntryDetail, JournalEntry, Expense } = require('../models');
const ACCOUNT_TYPES = ['ASSET','LIABILITY','EQUITY','REVENUE','EXPENSE'];

const HIERARCHY_INCLUDE = [
  { model: Account, as: 'parent', attributes: ['id', 'code', 'name', 'type', 'is_active'] },
  { model: Account, as: 'children', attributes: ['id', 'code', 'name', 'type', 'is_active'], required: false },
];

async function usage(item) {
  const [journalUsage, postedUsage, expenseUsage, childUsage] = await Promise.all([
    JournalEntryDetail.count({ where: { account_id: item.id } }),
    JournalEntryDetail.count({ include: [{ model: JournalEntry, where: { status: 'POSTED' }, attributes: [] }], where: { account_id: item.id } }),
    Expense.count({ where: { account_id: item.id } }),
    Account.count({ where: { parent_id: item.id } }),
  ]);
  return { journalUsage, postedUsage, expenseUsage, childUsage };
}

function hierarchy(item) {
  const json = item.toJSON();
  const children = (json.children || []).map((c) => ({ id: c.id, code: c.code, name: c.name, type: c.type, is_active: c.is_active }));
  return {
    ...json,
    parent: json.parent || null,
    children,
    child_accounts: children.length,
    hierarchy_role: json.parent_id ? (children.length ? 'BOTH' : 'CHILD') : (children.length ? 'PARENT' : 'STANDALONE'),
  };
}

async function validateParent(parentId, itemId, type) {
  if (!parentId) return null;
  if (String(parentId) === String(itemId)) throw Object.assign(new Error('An account cannot be its own parent'), { status: 400 });
  const parent = await Account.findByPk(parentId);
  if (!parent) throw Object.assign(new Error('Parent account not found'), { status: 400 });
  if (!parent.is_active) throw Object.assign(new Error('Parent account must be active'), { status: 400 });
  if (type && parent.type !== type) throw Object.assign(new Error('Parent account must have the same account type'), { status: 400 });
  const seen = new Set([String(parentId)]);
  let current = parent;
  while (current.parent_id) {
    const next = await Account.findByPk(current.parent_id);
    if (!next || seen.has(String(next.id))) break;
    if (String(next.id) === String(itemId)) throw Object.assign(new Error('Account hierarchy cycle detected'), { status: 400 });
    seen.add(String(next.id));
    current = next;
  }
  return parent;
}

router.get('/', async (req, res, next) => {
  try {
    const where = {};
    if (req.query.type) where.type = req.query.type;
    if (req.query.active !== undefined) where.is_active = req.query.active !== 'false';
    if (req.query.search) where[Op.or] = [
      { name: { [Op.like]: `%${req.query.search}%` } },
      { code: { [Op.like]: `%${req.query.search}%` } },
    ];
    const rows = await Account.findAll({ where, order: [['code', 'ASC']], include: HIERARCHY_INCLUDE });
    const enriched = await Promise.all(rows.map(async item => {
      const u = await usage(item);
      const h = hierarchy(item);
      return { ...h, child_accounts: h.child_accounts, posted_journal_usage: u.postedUsage, journal_usage: u.journalUsage, expense_usage: u.expenseUsage };
    }));
    res.json(enriched);
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { code, name, type, parent_id, description } = req.body;
    if (!code || !name || !type) return res.status(400).json({ error: 'code, name and type are required' });
    if (!ACCOUNT_TYPES.includes(type)) return res.status(400).json({ error: 'Invalid account type' });
    await validateParent(parent_id || null, null, type);
    res.status(201).json(await Account.create({ code, name, type, parent_id: parent_id || null, description: description || null }));
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const item = await Account.findByPk(req.params.id, { include: HIERARCHY_INCLUDE });
    if (!item) return res.status(404).json({ error: 'Account not found' });
    res.json(hierarchy(item));
  } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const item = await Account.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: 'Account not found' });
    const allowed = ['code', 'name', 'type', 'parent_id', 'description', 'is_active'];
    const changes = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
    if (changes.type && !ACCOUNT_TYPES.includes(changes.type)) return res.status(400).json({ error: 'Invalid account type' });
    const u = await usage(item);
    if (u.postedUsage && (changes.code !== undefined && changes.code !== item.code || changes.type !== undefined && changes.type !== item.type)) {
      return res.status(409).json({ error: 'Code and account type cannot change after posted accounting history exists.', posted_journal_usage: u.postedUsage });
    }
    const nextType = changes.type || item.type;
    if (changes.parent_id !== undefined) await validateParent(changes.parent_id || null, item.id, nextType);
    if (changes.is_active === false && item.is_active && u.postedUsage) {
      return res.status(409).json({ error: 'Account with posted accounting history cannot be deactivated. Preserve it for reporting integrity.', posted_journal_usage: u.postedUsage });
    }
    await item.update(changes);
    const refreshed = await Account.findByPk(item.id, { include: HIERARCHY_INCLUDE });
    res.json({ ...hierarchy(refreshed), posted_journal_usage: u.postedUsage, journal_usage: u.journalUsage, expense_usage: u.expenseUsage });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const item = await Account.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: 'Account not found' });
    const u = await usage(item);
    if (u.journalUsage || u.expenseUsage || u.childUsage) {
      await item.update({ is_active: false });
      return res.status(409).json({
        error: 'Account has accounting history or child accounts and cannot be permanently deleted. It was deactivated instead.',
        deactivated: true,
        usage: { journal_entries: u.journalUsage, posted_journal_entries: u.postedUsage, expenses: u.expenseUsage, child_accounts: u.childUsage },
      });
    }
    await item.destroy();
    res.json({ ok: true, deleted: item.id });
  } catch (e) { next(e); }
});

module.exports = router;
