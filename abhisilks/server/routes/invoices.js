// server/routes/invoices.js — invoice PDF download for orders
'use strict';

const router  = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const Order   = require('../models/Order');
const invoiceService = require('../services/invoiceService');

// GET /api/v1/orders/:id/invoice — download invoice PDF
router.get('/orders/:id/invoice', authMiddleware, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'title price')
      .lean();

    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Only owner or the order's customer can download
    const isOwner    = req.user.adminRole === 'owner';
    const isCustomer = String(order.userId) === String(req.user.id);
    if (!isOwner && !isCustomer) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const available = await invoiceService.isAvailable().catch(() => false);
    if (!available) {
      // Fallback: return a simple text invoice
      const lines = [
        'AbhiSilks™ — Tax Invoice',
        '═══════════════════════',
        `Order: ${order.orderNumber}`,
        `Date:  ${new Date(order.createdAt).toLocaleDateString('en-IN')}`,
        `Customer: ${order.customerInfo?.name}`,
        '',
        ...( order.items || []).map(i => `  ${i.product?.title || 'Item'} × ${i.quantity}  ₹${i.price}`),
        '',
        `Total: ₹${order.totalAmount}`,
        '',
        'Thank you for shopping with AbhiSilks!',
      ].join('\n');

      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename="invoice_${order.orderNumber}.txt"`);
      return res.send(lines);
    }

    const pdfBuffer = await invoiceService.generateInvoice(order._id.toString());
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice_${order.orderNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) { next(err); }
});

module.exports = router;
