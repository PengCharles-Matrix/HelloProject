const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  order_id: { type: DataTypes.UUID, allowNull: true },
  purchase_id: { type: DataTypes.UUID, allowNull: true },
  amount: { type: DataTypes.DECIMAL(18, 2), allowNull: false },
  method: { type: DataTypes.ENUM('CASH', 'BANK_TRANSFER', 'CARD', 'QR', 'OTHER'), allowNull: false },
  direction: { type: DataTypes.ENUM('RECEIPT', 'PAYMENT'), allowNull: false, defaultValue: 'RECEIPT' },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { type: DataTypes.ENUM('PENDING', 'COMPLETED', 'CANCELLED'), defaultValue: 'COMPLETED' },
}, { tableName: 'payments', underscored: true });

module.exports = Payment;
