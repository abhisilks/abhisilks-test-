// server/routes/auditLog.js — immutable audit log viewer for owner
'use strict';
const router = require('express').Router();
const { requireOwner } = require('../middleware/auth');
const AuditLog = require('../models/AuditLog');

// GET /api/v1/audit-log
router.get('/', requireOwner, async (req, res, next) => {
  try {
    const { from, to, actor, action, limit = 100, page = 1 } = req.query;
    const query = {};

    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = new Date(from);
      if (to)   query.timestamp.$lte = new Date(to);
    }
    if (actor)  query.actorId = actor;
    if (action) query.action  = action;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(query).sort({ timestamp: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      AuditLog.countDocuments(query),
    ]);

    res.json({ logs, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
});

// GET /api/v1/audit-log/export — CSV download
router.get('/export', requireOwner, async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const query = {};
    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = new Date(from);
      if (to)   query.timestamp.$lte = new Date(to);
    }

    const logs = await AuditLog.find(query).sort({ timestamp: -1 }).limit(5000).lean();

    const header = 'timestamp,action,actorRole,actorName,targetType,targetDescription,result,ipAddress\n';
    const rows = logs.map(l =>
      [
        new Date(l.timestamp).toISOString(),
        l.action || '',
        l.actorRole || '',
        (l.actorName || '').replace(/,/g, ' '),
        l.targetType || '',
        (l.targetDescription || '').replace(/,/g, ' '),
        l.result || '',
        l.ipAddress || '',
      ].join(',')
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit-log-${Date.now()}.csv"`);
    res.send(header + rows);
  } catch (err) { next(err); }
});

module.exports = router;
