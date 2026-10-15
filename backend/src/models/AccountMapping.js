const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AccountMapping = sequelize.define('AccountMapping', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  key: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  account_id: { type: DataTypes.UUID, allowNull: false },
  description: { type: DataTypes.STRING(200), allowNull: true },
}, { tableName: 'account_mappings', underscored: true });

module.exports = AccountMapping;
