const { Account, AccountMapping, sequelize } = require('../models');

// The single source of truth for system-owned accounts. Every automated posting
// resolves its accounts through these keys instead of guessing by name/type.
const DEFAULT_ACCOUNTS = {
  CASH: { code: '1000', name: 'Cash', type: 'ASSET' },
  ACCOUNTS_RECEIVABLE: { code: '1200', name: 'Accounts Receivable', type: 'ASSET' },
  INPUT_TAX_RECOVERABLE: { code: '1400', name: 'Input Tax Recoverable', type: 'ASSET' },
  ACCOUNTS_PAYABLE: { code: '2000', name: 'Accounts Payable', type: 'LIABILITY' },
  SALES_TAX_PAYABLE: { code: '2100', name: 'Sales Tax Payable', type: 'LIABILITY' },
  UNALLOCATED_PAYMENTS: { code: '2190', name: 'Unallocated Payments', type: 'LIABILITY' },
  SALES_REVENUE: { code: '4000', name: 'Sales Revenue', type: 'REVENUE' },
  PURCHASES_EXPENSE: { code: '5000', name: 'Purchases Expense', type: 'EXPENSE' },
};

async function findFreeCode(code, transaction) {
  let candidate = code;
  let suffix = 1;
  while (await Account.findOne({ where: { code: candidate }, transaction })) {
    candidate = `${code}-${suffix++}`;
  }
  return candidate;
}

async function resolveAccount(key, transaction) {
  const definition = DEFAULT_ACCOUNTS[key];
  if (!definition) throw Object.assign(new Error(`Unknown account mapping key: ${key}`), { statusCode: 500 });

  const mapping = await AccountMapping.findOne({ where: { key }, transaction });
  if (mapping) {
    const mapped = await Account.findByPk(mapping.account_id, { transaction });
    if (mapped) return mapped;
  }

  let account = await Account.findOne({ where: { code: definition.code, type: definition.type }, transaction });
  if (!account) account = await Account.findOne({ where: { name: definition.name, type: definition.type }, transaction });
  if (!account) {
    account = await Account.create({
      code: await findFreeCode(definition.code, transaction),
      name: definition.name,
      type: definition.type,
      description: `System account for ${definition.name}`,
    }, { transaction });
  }

  await AccountMapping.upsert(
    { key, account_id: account.id, description: definition.name },
    { transaction }
  );
  return account;
}

module.exports = { resolveAccount, DEFAULT_ACCOUNTS };
