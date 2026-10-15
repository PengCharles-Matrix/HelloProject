const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const models = require('./models');
const { sequelize, Account, JournalEntry, Expense, Payment, AuditLog } = models;
const accounts = require('./routes/accounts');
const journals = require('./routes/journalEntries');
const expenses = require('./routes/expenses');
const payments = require('./routes/payments');
const reports = require('./routes/reports');
const audit = require('./routes/audit');
const products = require('./routes/products');
const orders = require('./routes/orders');
const purchases = require('./routes/purchases');
const auth = require('./routes/auth');
const { authenticate } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || 'uploads')));
app.get('/api/health', (req, res) => res.json({ ok: true, service: 'finance-accounting-backend', auth_required: process.env.REQUIRE_AUTH === 'true' }));
app.use('/api/auth', auth);

const protectedRoutes = [
  ['/api/accounts', accounts], ['/api/journal-entries', journals], ['/api/expenses', expenses],
  ['/api/payments', payments], ['/api/reports', reports], ['/api/audit', audit],
  ['/api/products', products], ['/api/orders', orders], ['/api/purchases', purchases]
];
for (const [prefix, router] of protectedRoutes) {
  if (process.env.REQUIRE_AUTH === 'true') app.use(prefix, authenticate, router);
  else app.use(prefix, router);
}

const audited = [
  [Account, 'Account'], [JournalEntry, 'Journal Entry'], [Expense, 'Expense'], [Payment, 'Payment']
];
for (const [Model, entity] of audited) {
  Model.addHook('afterCreate', async (instance) => {
    await AuditLog.create({
      action: 'CREATE', entity, entity_id: instance.id,
      description: `${entity} created`,
      actor: 'local-user',
      metadata: instance.toJSON()
    });
  });
  Model.addHook('afterUpdate', async (instance) => {
    await AuditLog.create({
      action: 'UPDATE', entity, entity_id: instance.id,
      description: `${entity} updated`,
      actor: 'local-user',
      metadata: instance.toJSON()
    });
  });
  Model.addHook('afterDestroy', async (instance) => {
    await AuditLog.create({
      action: 'DELETE', entity, entity_id: instance.id,
      description: `${entity} deleted`,
      actor: 'local-user',
      metadata: instance.toJSON()
    });
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  const status = Number(err.statusCode || err.status || 500);
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: err.message || 'Internal server error' });
});

const port = Number(process.env.PORT || 3000);
const { runMigrations } = require('./migrations');
sequelize.sync()
  .then(() => runMigrations(sequelize))
  .then(() => app.listen(port, () => console.log(`Finance API listening on ${port}`)))
  .catch(err => { console.error('Database startup failed:', err.message); process.exit(1); });
