// server/routes/finance.js — Finance export endpoint
'use strict';

const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const WalletLedger  = require('../models/WalletLedger');
const Order         = require('../models/Order');
const logger        = require('../utils/logger');

// GET /api/v1/finance/export — CSV download of all transactions
router.get('/export', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const { type = 'transactions', from, to } = req.query;

    const filter = {};
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to)   filter.createdAt.$lte = new Date(to);
    }

    let rows = [];

    if (type === 'transactions' || type === 'all') {
      const ledger = await WalletLedger.find(filter).sort({ createdAt: -1 }).limit(5000).lean();
      rows = ledger.map(l => ({
        date:        new Date(l.createdAt).toLocaleDateString('en-IN'),
        type:        l.type || 'transaction',
        description: l.description || '',
        amount_paise:l.amount || 0,
        amount_rs:   Math.round((l.amount || 0) / 100),
        balance_rs:  Math.round((l.balancePaise || 0) / 100),
      }));
    }

    if (type === 'escrow' || type === 'all') {
      const orders = await Order.find({
        escrowStatus: { $in: ['released', 'held'] },
        ...filter,
      }).select('orderNumber totalAmount escrowStatus escrowReleasedAt createdAt').limit(1000).lean();
      const escrowRows = orders.map(o => ({
        date:        new Date(o.createdAt).toLocaleDateString('en-IN'),
        type:        'escrow',
        description: `Order ${o.orderNumber} — ${o.escrowStatus}`,
        amount_rs:   o.totalAmount || 0,
        balance_rs:  '',
      }));
      rows = [...rows, ...escrowRows];
    }

    if (type === 'audit') {
      // Return empty audit export (audit logs are immutable and not in WalletLedger)
      rows = [{ date: new Date().toLocaleDateString('en-IN'), type: 'audit', description: 'Audit log export — see server logs for immutable records', amount_rs: 0 }];
    }

    // Build CSV
    const headers = Object.keys(rows[0] || { date:'', type:'', description:'', amount_rs:'' });
    const csvLines = [
      headers.join(','),
      ...rows.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ];
    const csv = csvLines.join('\n');

    const filename = `abhisilks_${type}_${new Date().toISOString().slice(0,10)}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) { next(err); }
});

module.exports = router;
