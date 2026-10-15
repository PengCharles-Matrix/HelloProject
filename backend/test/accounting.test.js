process.env.DB_DIALECT = 'sqlite';
process.env.DB_STORAGE = ':memory:';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sequelize, Account, JournalEntry, Order, OrderLine, AccountMapping } = require('../src/models');
const { createJournal, postJournal } = require('../src/services/journalService');
const { createOrderJournal, reverseJournal } = require('../src/services/accountingService');
const { trialBalance, incomeStatement, balanceSheet, balances } = require('../src/services/reportService');

let cash, revenue, expense, inactive;

test.before(async () => {
  await sequelize.sync({ force: true });
  cash = await Account.create({ code: '1000', name: 'Cash', type: 'ASSET' });
  revenue = await Account.create({ code: '4000', name: 'Sales Revenue', type: 'REVENUE' });
  expense = await Account.create({ code: '5000', name: 'Rent Expense', type: 'EXPENSE' });
  inactive = await Account.create({ code: '9000', name: 'Inactive', type: 'EXPENSE', is_active: false });
});

test.after(async () => { await sequelize.close(); });

test('createJournal rejects a single-line entry', async () => {
  await assert.rejects(
    () => createJournal({ reference: 'J1', date: '2026-01-01', details: [{ account_id: cash.id, debit: 1 }] }),
    /at least two detail lines/
  );
});

test('createJournal rejects an unbalanced entry', async () => {
  await assert.rejects(
    () => createJournal({ reference: 'J2', date: '2026-01-01', details: [
      { account_id: cash.id, debit: 100 }, { account_id: revenue.id, credit: 90 },
    ] }),
    /not balanced/
  );
});

test('createJournal rejects a line with both debit and credit', async () => {
  await assert.rejects(
    () => createJournal({ reference: 'J3', date: '2026-01-01', details: [
      { account_id: cash.id, debit: 100, credit: 100 }, { account_id: revenue.id, credit: 100 },
    ] }),
    /either a positive debit or a positive credit/
  );
});

test('createJournal rejects inactive accounts', async () => {
  await assert.rejects(
    () => createJournal({ reference: 'J4', date: '2026-01-01', details: [
      { account_id: cash.id, debit: 100 }, { account_id: inactive.id, credit: 100 },
    ] }),
    /inactive accounts/
  );
});

test('draft does not affect reports until posted', async () => {
  const entry = await createJournal({ reference: 'J5', date: '2026-01-15', description: 'Sale', details: [
    { account_id: cash.id, debit: 250 }, { account_id: revenue.id, credit: 250 },
  ] });
  assert.equal(entry.status, 'DRAFT');
  let inc = await incomeStatement('2026-01-01', '2026-01-31');
  assert.equal(inc.totalRevenue, 0);

  const posted = await postJournal(entry.id);
  assert.equal(posted.status, 'POSTED');
  inc = await incomeStatement('2026-01-01', '2026-01-31');
  assert.equal(inc.totalRevenue, 250);
});

test('income statement and trial balance compute correctly', async () => {
  const e = await createJournal({ reference: 'J6', date: '2026-02-10', details: [
    { account_id: expense.id, debit: 40 }, { account_id: cash.id, credit: 40 },
  ] });
  await postJournal(e.id);

  const inc = await incomeStatement('2026-02-01', '2026-02-28');
  assert.equal(inc.totalExpenses, 40);
  assert.equal(inc.netIncome, -40);

  const tb = await trialBalance('2026-02-01', '2026-02-28');
  assert.equal(tb.totals.debit, tb.totals.credit);
});

test('balance sheet balances and folds net income into equity', async () => {
  const bs = await balanceSheet(null, '2026-12-31');
  assert.equal(bs.balanced, true);
  assert.ok(Math.abs(bs.totalAssets - (bs.totalLiabilities + bs.totalEquity)) < 0.005);
});

test('automated order posting resolves accounts and produces a balanced POSTED entry', async () => {
  const order = await Order.create({ order_number: 'ORD-T1', customer_name: 'Acme', date: '2026-03-01', amount: 110 });
  await OrderLine.bulkCreate([{
    order_id: order.id, description: 'Widget', quantity: 1, unit_price: 100, discount: 0,
    tax_rate: 10, tax_amount: 10, line_subtotal: 100, line_total: 110,
  }]);
  const journal = await createOrderJournal(order, undefined);
  assert.equal(journal.status, 'POSTED');
  const debit = journal.details.reduce((s, d) => s + Number(d.debit), 0);
  const credit = journal.details.reduce((s, d) => s + Number(d.credit), 0);
  assert.equal(debit, 110);
  assert.equal(credit, 110);
  assert.ok(await AccountMapping.findOne({ where: { key: 'SALES_REVENUE' } }));
});

test('reverseJournal marks the original REVERSED and removes it from reports', async () => {
  const before = await balances(null, null);
  const entry = await createJournal({ reference: 'J7', date: '2026-04-01', details: [
    { account_id: cash.id, debit: 500 }, { account_id: revenue.id, credit: 500 },
  ] });
  await postJournal(entry.id);
  const afterPost = await balances(null, null);
  const cashAfterPost = afterPost.find((b) => b.id === cash.id).balance;

  const reversal = await reverseJournal(entry.id, undefined);
  assert.equal(reversal.status, 'REVERSED');
  const refreshed = await JournalEntry.findByPk(entry.id);
  assert.equal(refreshed.status, 'REVERSED');

  const afterReverse = await balances(null, null);
  const cashAfterReverse = (afterReverse.find((b) => b.id === cash.id) || { balance: 0 }).balance;
  assert.equal(cashAfterReverse, cashAfterPost - 500);
  assert.ok(before.length >= 0);
});
