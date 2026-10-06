const { AuditLog } = require('../models');

async function audit(action, entity, entityId, description, metadata = null, transaction) {
  try {
    await AuditLog.create({ action, entity, entity_id: entityId || null, description, actor: 'local-user', metadata }, transaction ? { transaction } : undefined);
  } catch (e) {
    console.error('Audit logging failed:', e.message);
  }
}
module.exports = { audit };
