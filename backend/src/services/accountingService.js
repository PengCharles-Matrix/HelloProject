const { JournalEntry, JournalEntryDetail, OrderLine, PurchaseLine } = require('../models');
const { createJournal } = require('./journalService');
const { resolveAccount } = require('./accountResolver');

const CASH_METHODS = new Set(['CASH', 'BANK_TRANSFER', 'CARD', 'QR', 'OTHER']);

// Every automated posting funnels through createJournal so that balance,
// structure and account-activity rules are enforced in exactly one place.

async function createExpenseJournal(expense, transaction) {
  const cash = await resolveAccount('CASH', transaction);
  return createJournal({
    reference: `EXP-${expense.id}`,
    date: expense.date,
    description: `Expense: ${expense.title}`,
    status: 'POSTED',
    details: [
      { account_id: expense.account_id, description: expense.title, debit: expense.amount, credit: 0 },
      { account_id: cash.id, description: `Payment for ${expense.title}`, debit: 0, credit: expense.amount },
    ],
  }, transaction);
}

async function documentTotals(Model, fk, id, fallback) {
  const lines = await Model.findAll({ where: { [fk]: id } });
  if (!lines.length) return { subtotal: Number(fallback), tax: 0, total: Number(fallback) };
  return {
    subtotal: Number(lines.reduce((s, x) => s + Number(x.line_subtotal || 0), 0).toFixed(2)),
    tax: Number(lines.reduce((s, x) => s + Number(x.tax_amount || 0), 0).toFixed(2)),
    total: Number(lines.reduce((s, x) => s + Number(x.line_total || 0), 0).toFixed(2)),
  };
}

async function createOrderJournal(order, transaction) {
  const revenue = await resolveAccount('SALES_REVENUE', transaction);
  const receivable = await resolveAccount('ACCOUNTS_RECEIVABLE', transaction);
  const tax = await resolveAccount('SALES_TAX_PAYABLE', transaction);
  const totals = await documentTotals(OrderLine, 'order_id', order.id, order.amount);
  const details = [
    { account_id: receivable.id, description: `Receivable for ${order.order_number}`, debit: totals.total, credit: 0 },
    { account_id: revenue.id, description: `Revenue for ${order.order_number}`, debit: 0, credit: totals.subtotal },
  ];
  if (totals.tax > 0) details.push({ account_id: tax.id, description: `Sales tax for ${order.order_number}`, debit: 0, credit: totals.tax });
  return createJournal({
    reference: `ORD-${order.id}`,
    date: order.date,
    description: `Sales order: ${order.order_number}`,
    status: 'POSTED',
    details,
  }, transaction);
}

async function createPurchaseJournal(purchase, transaction) {
  const expense = await resolveAccount('PURCHASES_EXPENSE', transaction);
  const payable = await resolveAccount('ACCOUNTS_PAYABLE', transaction);
  const tax = await resolveAccount('INPUT_TAX_RECOVERABLE', transaction);
  const totals = await documentTotals(PurchaseLine, 'purchase_id', purchase.id, purchase.amount);
  const details = [
    { account_id: expense.id, description: `Purchase for ${purchase.purchase_number}`, debit: totals.subtotal, credit: 0 },
    { account_id: payable.id, description: `Payable for ${purchase.purchase_number}`, debit: 0, credit: totals.total },
  ];
  if (totals.tax > 0) details.push({ account_id: tax.id, description: `Input tax for ${purchase.purchase_number}`, debit: totals.tax, credit: 0 });
  return createJournal({
    reference: `PUR-${purchase.id}`,
    date: purchase.date,
    description: `Purchase: ${purchase.purchase_number}`,
    status: 'POSTED',
    details,
  }, transaction);
}

async function reverseJournal(originalId, transaction) {
  const original = await JournalEntry.findByPk(originalId, {
    transaction, lock: transaction ? transaction.LOCK.UPDATE : undefined,
  });
  if (!original) { const e = new Error('Journal entry not found'); e.statusCode = 404; throw e; }
  if (original.status !== 'POSTED') { const e = new Error('Only POSTED journal entries can be reversed'); e.statusCode = 400; throw e; }

  // Reversal is by exclusion: the report/ledger layer counts only POSTED entries,
  // so voiding the original nets its effect to zero with no offsetting row.
  await original.update({ status: 'REVERSED' }, { transaction });
  return original;
}

async function createPaymentJournal(payment, transaction) {
  if (!CASH_METHODS.has(payment.method)) throw new Error('Unsupported payment method');
  const cash = await resolveAccount('CASH', transaction);
  const direction = payment.direction === 'PAYMENT' ? 'PAYMENT' : 'RECEIPT';

  let counterparty; let cashDebit = true; let cashDescription = 'Payment received'; let counterpartyDescription = 'Settlement of accounts receivable';
  if (payment.order_id) {
    counterparty = await resolveAccount('ACCOUNTS_RECEIVABLE', transaction);
  } else if (payment.purchase_id) {
    counterparty = await resolveAccount('ACCOUNTS_PAYABLE', transaction);
    counterpartyDescription = 'Settlement of accounts payable';
    cashDebit = false; cashDescription = 'Payment to supplier';
  } else {
    counterparty = await resolveAccount('UNALLOCATED_PAYMENTS', transaction);
    counterpartyDescription = 'Unallocated payment clearing';
    if (direction === 'PAYMENT') { cashDebit = false; cashDescription = 'Cash payment'; }
  }

  const details = cashDebit ? [
    { account_id: cash.id, description: cashDescription, debit: payment.amount, credit: 0 },
    { account_id: counterparty.id, description: counterpartyDescription, debit: 0, credit: payment.amount },
  ] : [
    { account_id: counterparty.id, description: counterpartyDescription, debit: payment.amount, credit: 0 },
    { account_id: cash.id, description: cashDescription, debit: 0, credit: payment.amount },
  ];

  return createJournal({
    reference: `PAY-${payment.id}`,
    date: payment.date,
    description: `Payment: ${payment.method}`,
    status: 'POSTED',
    details,
  }, transaction);
}

module.exports = { createExpenseJournal, createPaymentJournal, createOrderJournal, createPurchaseJournal, reverseJournal };
