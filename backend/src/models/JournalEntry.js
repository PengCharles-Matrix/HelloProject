const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const JournalEntry = sequelize.define('JournalEntry', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  reference: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.ENUM('DRAFT', 'POSTED', 'REVERSED'), defaultValue: 'DRAFT' },
}, { tableName: 'journal_entries', underscored: true });

module.exports = JournalEntry;
