// server/services/auditService.js — permanent audit log, never throws
'use strict';
const logger = require('../utils/logger');

async function log(params) {
  try {
    const AuditLog = require('../models/AuditLog');
    await AuditLog.create(params);
  } catch (err) {
    logger.error('[Audit] Failed to write audit log:', err.message);
  }
}

async function logApproval(actorId, role, approvalId, action, reason) {
  return log({
    action,
    actorId,
    actorRole:       role,
    targetType:      'approval',
    targetId:        approvalId,
    targetDescription: `Approval ${action}`,
    reason,
    result:          'success',
  });
}

async function logAgentAction(agentName, action, targetId, result = 'success') {
  return log({
    action,
    actorRole:       'agent',
    actorName:       agentName,
    targetType:      'agent',
    targetId,
    result,
  });
}

async function logSecurityEvent(type, ipAddress, details) {
  return log({
    action:     type,
    actorRole:  'system',
    targetType: 'system',
    ipAddress,
    targetDescription: JSON.stringify(details),
    result:     'failure',
  });
}

async function logFinancialAction(actorId, action, amount, orderId) {
  return log({
    action,
    actorId,
    actorRole:  'system',
    targetType: 'financial',
    targetId:   orderId,
    targetDescription: `Amount: ₹${amount}`,
    result:     'success',
  });
}

async function logAdminAction(actorId, role, action, targetId, changes) {
  return log({
    action,
    actorId,
    actorRole:  role,
    targetType: 'admin',
    targetId,
    changes,
    result:     'success',
  });
}

module.exports = { log, logApproval, logAgentAction, logSecurityEvent, logFinancialAction, logAdminAction };
