const { Op } = require('sequelize');
const { Account, JournalEntry, JournalEntryDetail } = require('../models');

function range(from, to) {
  const where = { status: 'POSTED' };
  if (from || to) where.date = {};
  if (from) where.date[Op.gte] = from;
  if (to) where.date[Op.lte] = to;
  return where;
}

async function ledger(from, to, accountId) {
  const detailWhere = accountId ? { account_id: accountId } : undefined;
  return JournalEntryDetail.findAll({
    where: detailWhere,
    include: [
      { model: Account, required: true },
      { model: JournalEntry, required: true, where: range(from, to) },
    ],
    order: [[JournalEntry, 'date', 'ASC'], [JournalEntry, 'createdAt', 'ASC']],
  });
}

async function balances(from, to) {
  const [rows, allAccounts] = await Promise.all([
    ledger(from, to),
    Account.findAll({ where: { is_active: true } }),
  ]);
  const map = new Map();
  for (const a of allAccounts) {
    map.set(a.id, { id: a.id, code: a.code, name: a.name, type: a.type, debit: 0, credit: 0 });
  }
  for (const r of rows) {
    const a = r.Account;
    if (!map.has(a.id)) {
      map.set(a.id, { id: a.id, code: a.code, name: a.name, type: a.type, debit: 0, credit: 0 });
    }
    const x = map.get(a.id);
    x.debit += Number(r.debit || 0);
    x.credit += Number(r.credit || 0);
  }
  return [...map.values()].map(x => ({ ...x, balance: x.debit - x.credit }));
}

async function accountLedger(accountId, from, to) {
  const account = await Account.findByPk(accountId);
  if (!account) { const e = new Error('Account not found'); e.statusCode = 404; throw e; }
  const rows = await ledger(from, to, accountId);
  let running = 0;
  const isCreditNormal = ['REVENUE','LIABILITY','EQUITY'].includes(account.type);
  const entries = rows.map(r => {
    const debit = Number(r.debit || 0), credit = Number(r.credit || 0);
    running += isCreditNormal ? (credit - debit) : (debit - credit);
    return { id:r.id, journal_entry_id:r.journal_entry_id, date:r.JournalEntry.date,
      reference:r.JournalEntry.reference, description:r.description || r.JournalEntry.description || '',
      debit, credit, balance:running };
  });
  const totalDebit = entries.reduce((s,x)=>s+x.debit,0);
  const totalCredit = entries.reduce((s,x)=>s+x.credit,0);
  const totalByType = isCreditNormal ? (totalCredit - totalDebit) : (totalDebit - totalCredit);
  return { account, from:from || null, to:to || null, entries,
    totals:{
      debit: totalDebit,
      credit: totalCredit,
      net: totalByType,
      journal_entries: new Set(entries.map(x=>x.journal_entry_id)).size
    },
    endingBalance:running };
}

async function trialBalance(from, to) {
  const bs = await balances(from, to);
  return { from:from||null, to:to||null, accounts:bs,
    totals:{ debit:bs.reduce((s,x)=>s+x.debit,0), credit:bs.reduce((s,x)=>s+x.credit,0) } };
}

async function incomeStatement(from, to) {
  const bs = await balances(from, to);
  const revenue = bs.filter(x=>x.type === 'REVENUE').map(x=>({...x, amount:x.credit-x.debit}));
  const expenses = bs.filter(x=>x.type === 'EXPENSE').map(x=>({...x, amount:x.debit-x.credit}));
  const totalRevenue = revenue.reduce((s,x)=>s+x.amount,0);
  const totalExpenses = expenses.reduce((s,x)=>s+x.amount,0);
  return { from:from||null, to:to||null, revenue, expenses, totalRevenue, totalExpenses, netIncome:totalRevenue-totalExpenses };
}

async function balanceSheet(from, to) {
  const bs = await balances(null, to);
  const assets=bs.filter(x=>x.type==='ASSET').map(x=>({...x,amount:x.debit-x.credit}));
  const liabilities=bs.filter(x=>x.type==='LIABILITY').map(x=>({...x,amount:x.credit-x.debit}));
  const equity=bs.filter(x=>x.type==='EQUITY').map(x=>({...x,amount:x.credit-x.debit}));
  const pnl=await incomeStatement(null,to);
  const totalAssets=assets.reduce((s,x)=>s+x.amount,0);
  const totalLiabilities=liabilities.reduce((s,x)=>s+x.amount,0);
  const equityAccountSum=equity.reduce((s,x)=>s+(x.debit-x.credit),0);
  const totalEquity=totalAssets-totalLiabilities+equityAccountSum;
  return { asOf:to||null, assets, liabilities, equity, retainedEarnings:pnl.netIncome,
    totalAssets,totalLiabilities,totalEquity,balanced:Math.abs(totalAssets-(totalLiabilities+totalEquity))<0.005 };
}

module.exports={trialBalance,incomeStatement,balanceSheet,balances,accountLedger};

// Keep report errors distinguishable from unexpected server failures.
