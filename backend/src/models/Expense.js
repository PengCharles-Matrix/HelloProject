const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Expense = sequelize.define('Expense', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  account_id: { type: DataTypes.UUID, allowNull: false },
  title: { type: DataTypes.STRING(200), allowNull: false },
  amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { type: DataTypes.ENUM('DRAFT', 'POSTED', 'CANCELLED'), defaultValue: 'DRAFT' },
  attachment_path: { type: DataTypes.STRING(500), allowNull: true },
}, { tableName: 'expenses', underscored: true });

module.exports = Expense;
