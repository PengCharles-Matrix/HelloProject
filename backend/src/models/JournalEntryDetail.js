const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JournalEntryDetail = sequelize.define('JournalEntryDetail', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  journal_entry_id: { type: DataTypes.UUID, allowNull: false },
  account_id: { type: DataTypes.UUID, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  debit: { type: DataTypes.DECIMAL(18, 2), defaultValue: 0 },
  credit: { type: DataTypes.DECIMAL(18, 2), defaultValue: 0 },
}, { tableName: 'journal_entry_details', underscored: true });

module.exports = JournalEntryDetail;
