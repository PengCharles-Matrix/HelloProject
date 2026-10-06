const router = require('express').Router();
const { Expense, Account, sequelize } = require('../models');
const { createExpenseJournal } = require('../services/accountingService');

router.get('/', async (req, res, next) => {
  try { res.json(await Expense.findAll({ include: Account, order: [['date', 'DESC']] })); } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const { account_id, title, amount, date } = req.body;
    if (!account_id || !title || !date || Number(amount) <= 0) return res.status(400).json({ error: 'account_id, title, positive amount and date are required' });
    const result = await sequelize.transaction(async transaction => {
      const account = await Account.findByPk(account_id, { transaction });
      if (!account || account.type !== 'EXPENSE') { const e = new Error('A valid EXPENSE account is required'); e.statusCode = 400; throw e; }
      const expense = await Expense.create({ account_id, title, amount, date, status: 'POSTED' }, { transaction });
      const journal = await createExpenseJournal(expense, transaction);
      return { expense, journal };
    });
    res.status(201).json(result);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try { const item = await Expense.findByPk(req.params.id, { include: Account }); if (!item) return res.status(404).json({ error: 'Expense not found' }); res.json(item); } catch (e) { next(e); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const item = await Expense.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: 'Expense not found' });
    if (item.status === 'POSTED') return res.status(400).json({ error: 'Posted expenses cannot be edited' });
    await item.update(req.body); res.json(item);
  } catch (e) { next(e); }
});
module.exports = router;
