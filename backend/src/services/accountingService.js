const { Op } = require('sequelize');
const { Account, JournalEntry, JournalEntryDetail, OrderLine, PurchaseLine } = require('../models');

const CASH_METHODS = new Set(['CASH', 'BANK_TRANSFER', 'CARD', 'QR', 'OTHER']);

async function findCashAccount(transaction) {
  const account = await Account.findOne({
    where: { type: 'ASSET', [Op.or]: [
      { code: { [Op.like]: '10%' }, name: { [Op.like]: '%cash%' } },
      { name: { [Op.like]: '%cash%' } },
      { name: { [Op.like]: '%bank%' } },
    ] }, transaction,
    order: [['code', 'ASC']],
  });
  if (!account) throw new Error('No cash or bank asset account is configured');
  return account;
}

async function createExpenseJournal(expense, transaction) {
  const cash = await findCashAccount(transaction);
  const reference = `EXP-${expense.id}`;
  const entry = await JournalEntry.create({ reference, date: expense.date,
    description: `Expense: ${expense.title}`, status: 'POSTED' }, { transaction });
  await JournalEntryDetail.bulkCreate([
    { journal_entry_id: entry.id, account_id: expense.account_id, description: expense.title,
      debit: expense.amount, credit: 0 },
    { journal_entry_id: entry.id, account_id: cash.id, description: `Payment for ${expense.title}`,
      debit: 0, credit: expense.amount },
  ], { transaction });
  return entry;
}

async function findOrCreateAccount(code, name, type, transaction, fallbackCode) {
  let account = await Account.findOne({ where: { name, type }, transaction });
  if (account) return account;
  account = await Account.findOne({ where: { code }, transaction });
  if (account && account.type === type && account.name === name) return account;
  if (account && account.type !== type) {
    code = fallbackCode || `${code}1`;
    account = await Account.findOne({ where: { code }, transaction });
  } else if (account) {
    code = fallbackCode || `${code}1`;
    account = await Account.findOne({ where: { code }, transaction });
  }
  if (!account) account = await Account.create({ code, name, type, description: `System account for ${name}` }, { transaction });
  return account;
}

async function documentTotals(Model, fk, id, fallback) {
  const lines = await Model.findAll({ where: { [fk]: id } });
  if (!lines.length) return { subtotal: Number(fallback), tax: 0, total: Number(fallback) };
  return { subtotal: Number(lines.reduce((s,x)=>s+Number(x.line_subtotal||0),0).toFixed(2)), tax: Number(lines.reduce((s,x)=>s+Number(x.tax_amount||0),0).toFixed(2)), total: Number(lines.reduce((s,x)=>s+Number(x.line_total||0),0).toFixed(2)) };
}

async function createOrderJournal(order, transaction) {
  const revenue = await findOrCreateAccount('4000', 'Sales Revenue', 'REVENUE', transaction);
  const receivable = await findOrCreateAccount('1200', 'Accounts Receivable', 'ASSET', transaction);
  const tax = await findOrCreateAccount('2100', 'Sales Tax Payable', 'LIABILITY', transaction);
  const totals = await documentTotals(OrderLine, 'order_id', order.id, order.amount);
  const entry = await JournalEntry.create({ reference: `ORD-${order.id}`, date: order.date, description: `Sales order: ${order.order_number}`, status: 'POSTED' }, { transaction });
  const lines=[{ journal_entry_id:entry.id, account_id:receivable.id, description:`Receivable for ${order.order_number}`, debit:totals.total, credit:0 },{ journal_entry_id:entry.id, account_id:revenue.id, description:`Revenue for ${order.order_number}`, debit:0, credit:totals.subtotal }];
  if(totals.tax>0) lines.push({journal_entry_id:entry.id,account_id:tax.id,description:`Sales tax for ${order.order_number}`,debit:0,credit:totals.tax});
  await JournalEntryDetail.bulkCreate(lines,{transaction}); return entry;
}

async function createPurchaseJournal(purchase, transaction) {
  const expense = await findOrCreateAccount('5000', 'Purchases Expense', 'EXPENSE', transaction, '5010');
  const payable = await findOrCreateAccount('2000', 'Accounts Payable', 'LIABILITY', transaction, '2010');
  const tax = await findOrCreateAccount('1300', 'Input Tax Recoverable', 'ASSET', transaction);
  const totals = await documentTotals(PurchaseLine, 'purchase_id', purchase.id, purchase.amount);
  const entry = await JournalEntry.create({ reference: `PUR-${purchase.id}`, date: purchase.date, description: `Purchase: ${purchase.purchase_number}`, status: 'POSTED' }, { transaction });
  const lines=[{journal_entry_id:entry.id,account_id:expense.id,description:`Purchase for ${purchase.purchase_number}`,debit:totals.subtotal,credit:0},{journal_entry_id:entry.id,account_id:payable.id,description:`Payable for ${purchase.purchase_number}`,debit:0,credit:totals.total}];
  if(totals.tax>0) lines.push({journal_entry_id:entry.id,account_id:tax.id,description:`Input tax for ${purchase.purchase_number}`,debit:totals.tax,credit:0});
  await JournalEntryDetail.bulkCreate(lines,{transaction}); return entry;
}

async function reverseJournal(originalId, transaction) {
  const original = await JournalEntry.findByPk(originalId, {
    include: [{ model: JournalEntryDetail, as: 'details' }],
    transaction, lock: transaction.LOCK.UPDATE,
  });
  if (!original) { const e = new Error('Journal entry not found'); e.statusCode = 404; throw e; }
  if (original.status !== 'POSTED') { const e = new Error('Only POSTED journal entries can be reversed'); e.statusCode = 400; throw e; }
  const reversal = await JournalEntry.create({
    reference: `REV-${original.reference}`, date: original.date,
    description: `Reversal of ${original.reference}: ${original.description || ''}`.trim(), status: 'POSTED'
  }, { transaction });
  await JournalEntryDetail.bulkCreate(original.details.map(d => ({
    journal_entry_id: reversal.id, account_id: d.account_id, description: `Reversal: ${d.description || ''}`.trim(),
    debit: d.credit, credit: d.debit,
  })), { transaction });
  await original.update({ status: 'REVERSED' }, { transaction });
  return reversal;
}

async function createPaymentJournal(payment, transaction) {
  if (!CASH_METHODS.has(payment.method)) throw new Error('Unsupported payment method');
  const cash = await findCashAccount(transaction);
  const reference = `PAY-${payment.id}`;
  const entry = await JournalEntry.create({ reference, date: payment.date,
    description: `Payment: ${payment.method}`, status: 'POSTED' }, { transaction });
  let counterparty; let cashDebit = true; let cashDescription = 'Payment received';
  if (payment.order_id) {
    counterparty = await findOrCreateAccount('1200', 'Accounts Receivable', 'ASSET', transaction);
  } else if (payment.purchase_id) {
    counterparty = await findOrCreateAccount('2000', 'Accounts Payable', 'LIABILITY', transaction);
    cashDebit = false; cashDescription = 'Payment to supplier';
  } else {
    counterparty = await findOrCreateAccount('1999', 'Payment Clearing', 'EQUITY', transaction);
    if (payment.direction === 'PAYMENT') { cashDebit = false; cashDescription = 'Cash payment'; }
  }
  const lines = cashDebit ? [
    { journal_entry_id: entry.id, account_id: cash.id, description: cashDescription, debit: payment.amount, credit: 0 },
    { journal_entry_id: entry.id, account_id: counterparty.id, description: payment.order_id ? 'Settlement of accounts receivable' : payment.purchase_id ? 'Settlement of accounts payable' : 'Payment clearing', debit: 0, credit: payment.amount },
  ] : [
    { journal_entry_id: entry.id, account_id: counterparty.id, description: 'Settlement of accounts payable', debit: payment.amount, credit: 0 },
    { journal_entry_id: entry.id, account_id: cash.id, description: cashDescription, debit: 0, credit: payment.amount },
  ];
  await JournalEntryDetail.bulkCreate(lines, { transaction });
  return entry;
}

module.exports = { createExpenseJournal, createPaymentJournal, createOrderJournal, createPurchaseJournal, findCashAccount, reverseJournal };
