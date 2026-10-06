const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AuditLog = sequelize.define('AuditLog', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  action: { type: DataTypes.STRING(40), allowNull: false },
  entity: { type: DataTypes.STRING(80), allowNull: false },
  entity_id: { type: DataTypes.STRING(80), allowNull: true },
  description: { type: DataTypes.STRING(500), allowNull: false },
  actor: { type: DataTypes.STRING(120), allowNull: false, defaultValue: 'local-user' },
  metadata: { type: DataTypes.JSON, allowNull: true },
}, { tableName: 'audit_logs', underscored: true, timestamps: true });

module.exports = AuditLog;
