const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Order = sequelize.define('Order', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  order_number: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  customer_name: { type: DataTypes.STRING(200), allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
  status: { type: DataTypes.ENUM('DRAFT', 'CONFIRMED', 'CANCELLED'), defaultValue: 'DRAFT' },
  notes: { type: DataTypes.TEXT, allowNull: true },
}, { tableName: 'orders', underscored: true });

module.exports = Order;
