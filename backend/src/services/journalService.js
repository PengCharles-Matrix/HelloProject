const { sequelize, JournalEntry, JournalEntryDetail, Account } = require('../models');

function fail(message, statusCode = 400) {
  const e = new Error(message);
  e.statusCode = statusCode;
  return e;
}

function normalizeDetails(details) {
  return details.map((d) => ({
    account_id: d.account_id,
    description: d.description || null,
    debit: Number(d.debit || 0),
    credit: Number(d.credit || 0),
  }));
}

async function validateDetails(details, transaction, { allowInactive = false } = {}) {
  if (!Array.isArray(details) || details.length < 2) throw fail('A journal entry must contain at least two detail lines.');
  const normalized = normalizeDetails(details);

  if (normalized.some((d) => !d.account_id)) throw fail('Every journal detail must have an account.');
  if (normalized.some((d) => !Number.isFinite(d.debit) || !Number.isFinite(d.credit))) throw fail('Debit and credit must be valid numbers.');
  if (normalized.some((d) => d.debit < 0 || d.credit < 0 || (d.debit > 0 && d.credit > 0) || (d.debit === 0 && d.credit === 0))) {
    throw fail('Each journal line must contain either a positive debit or a positive credit.');
  }

  const ids = [...new Set(normalized.map((d) => d.account_id))];
  const accounts = await Account.findAll({ where: { id: ids }, transaction });
  if (accounts.length !== ids.length) throw fail('One or more journal accounts do not exist.');
  if (!allowInactive && accounts.some((a) => !a.is_active)) throw fail('Journal entries cannot use inactive accounts.');

  const debit = normalized.reduce((s, d) => s + d.debit, 0);
  const credit = normalized.reduce((s, d) => s + d.credit, 0);
  if (debit <= 0) throw fail('A journal entry must have a positive total.');
  if (Math.abs(debit - credit) > 0.005) throw fail(`Journal is not balanced: debit=${debit.toFixed(2)}, credit=${credit.toFixed(2)}.`);

  return normalized;
}

async function createJournal({ reference, date, description, details, status = 'DRAFT' }, transaction, options = {}) {
  if (!reference || !date) throw fail('Reference and date are required.');
  if (!['DRAFT', 'POSTED'].includes(status)) throw fail('Invalid journal status.');

  const normalized = await validateDetails(details, transaction, options);
  const entry = await JournalEntry.create({
    reference: String(reference).trim(),
    date,
    description: description || null,
    status,
  }, { transaction });

  await JournalEntryDetail.bulkCreate(
    normalized.map((d) => ({ ...d, journal_entry_id: entry.id })),
    { transaction }
  );

  return JournalEntry.findByPk(entry.id, {
    include: { model: JournalEntryDetail, as: 'details', include: Account },
    transaction,
  });
}

async function postJournal(id) {
  return sequelize.transaction(async (transaction) => {
    const entry = await JournalEntry.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
      include: { model: JournalEntryDetail, as: 'details' },
    });
    if (!entry) throw fail('Journal entry not found.', 404);
    if (entry.status !== 'DRAFT') throw fail('Only draft journal entries can be posted.');

    await validateDetails(entry.details.map((d) => ({
      account_id: d.account_id,
      description: d.description,
      debit: d.debit,
      credit: d.credit,
    })), transaction);

    await entry.update({ status: 'POSTED' }, { transaction });
    return JournalEntry.findByPk(id, {
      include: { model: JournalEntryDetail, as: 'details', include: Account },
      transaction,
    });
  });
}

module.exports = { createJournal, postJournal, validateDetails };
