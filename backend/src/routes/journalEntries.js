const router = require('express').Router();
const { JournalEntry, JournalEntryDetail, Account, sequelize } = require('../models');
const { createJournal, postJournal } = require('../services/journalService');

router.get('/', async (req, res, next) => {
  try { res.json(await JournalEntry.findAll({ include: { model: JournalEntryDetail, as: 'details', include: Account }, order: [['date', 'DESC']] })); } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try { const result = await sequelize.transaction((t) => createJournal(req.body, t)); res.status(201).json(result); } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try { const item = await JournalEntry.findByPk(req.params.id, { include: { model: JournalEntryDetail, as: 'details', include: Account } }); if (!item) return res.status(404).json({ error: 'Journal entry not found' }); res.json(item); } catch (e) { next(e); }
});

router.post('/:id/post', async (req, res, next) => {
  try { res.json(await postJournal(req.params.id)); } catch (e) { next(e); }
});
module.exports = router;
