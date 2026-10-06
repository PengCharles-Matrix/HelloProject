const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Purchase = sequelize.define('Purchase', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  purchase_number: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  supplier_name: { type: DataTypes.STRING(200), allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
  status: { type: DataTypes.ENUM('DRAFT', 'CONFIRMED', 'CANCELLED'), defaultValue: 'DRAFT' },
  notes: { type: DataTypes.TEXT, allowNull: true },
}, { tableName: 'purchases', underscored: true });

module.exports = Purchase;
