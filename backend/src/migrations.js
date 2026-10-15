const { DataTypes } = require('sequelize');

// Lightweight, idempotent migration runner. Unlike sequelize.sync() alone, this
// can evolve existing tables (sync() never alters). Each migration is recorded
// by name in `schema_migrations` so it runs at most once.
const MIGRATIONS = [
  {
    name: '001-payments-direction',
    async up(sequelize) {
      const qi = sequelize.getQueryInterface();
      const columns = await qi.describeTable('payments');
      if (!columns.direction) {
        await qi.addColumn('payments', 'direction', {
          type: DataTypes.ENUM('RECEIPT', 'PAYMENT'),
          allowNull: false,
          defaultValue: 'RECEIPT',
        });
      }
    },
  },
];

async function ensureMigrationsTable(sequelize) {
  const qi = sequelize.getQueryInterface();
  const tables = await qi.showAllTables();
  const normalized = tables.map((t) => (typeof t === 'string' ? t : Object.values(t)[0]));
  if (normalized.includes('schema_migrations')) return;
  await qi.createTable('schema_migrations', {
    name: { type: DataTypes.STRING(120), primaryKey: true, allowNull: false },
    applied_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  });
}

async function runMigrations(sequelize) {
  await ensureMigrationsTable(sequelize);
  const applied = new Set(
    (await sequelize.query('SELECT name FROM schema_migrations', { type: sequelize.QueryTypes.SELECT }))
      .map((r) => r.name)
  );
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.name)) continue;
    await migration.up(sequelize);
    await sequelize.query('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)', {
      replacements: [migration.name, new Date()],
    });
    console.log(`Migration applied: ${migration.name}`);
  }
}

module.exports = { runMigrations, MIGRATIONS };
