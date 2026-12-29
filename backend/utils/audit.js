import AuditLog from '../models/AuditLog.js';

export async function logAudit({ actorId = null, actorRole = 'system', action, targetModel = '', targetId = '', details = {}, ipAddress = '' }) {
  try {
    await AuditLog.create({
      actorId,
      actorRole,
      action,
      targetModel,
      targetId: String(targetId || ''),
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
}
