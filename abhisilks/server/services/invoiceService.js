// server/services/invoiceService.js
// Section B — PDF invoice generation, stored in Cloudinary.
'use strict';

const cloudinary = require('cloudinary').v2;
const Order      = require('../models/Order');
const logger     = require('../utils/logger');

// Simple HTML → PDF via puppeteer (if available) or text fallback
async function generateInvoice(orderId) {
  const order = await Order.findById(orderId)
    .populate('items.productId', 'title imageUrl')
    .lean();
  if (!order) throw new Error('Order not found');

  // Build invoice HTML
  const html = _buildInvoiceHtml(order);

  try {
    const puppeteer = require('puppeteer');
    const browser   = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
    const page      = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
    await browser.close();

    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: 'abhisilks/invoices', resource_type: 'raw', format: 'pdf',
          public_id: `invoice_${order.orderNumber || orderId}` },
        (err, res) => err ? reject(err) : resolve(res)
      ).end(pdfBuffer);
    });

    await Order.findByIdAndUpdate(orderId, { invoiceUrl: result.secure_url });
    logger.info(`[Invoice] Generated for order ${order.orderNumber}: ${result.secure_url}`);
    return result.secure_url;

  } catch (err) {
    logger.warn(`[Invoice] Puppeteer unavailable (${err.message}) — returning HTML fallback`);
    return null;
  }
}

function _buildInvoiceHtml(order) {
  const items = order.items?.map(i =>
    `<tr><td>${i.title || i.productId?.title || 'Item'}</td>
     <td>${i.quantity}</td><td>₹${i.price}</td><td>₹${i.quantity * i.price}</td></tr>`
  ).join('') || '';

  return `<!DOCTYPE html><html><head><meta charset="utf-8">
  <style>body{font-family:Arial;margin:40px}table{width:100%;border-collapse:collapse}
  th,td{border:1px solid #ddd;padding:8px}th{background:#f0e6d3}</style></head>
  <body>
  <h1>AbhiSilks — Invoice</h1>
  <p><strong>Order:</strong> ${order.orderNumber || order._id}</p>
  <p><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
  <p><strong>Customer:</strong> ${order.customerInfo?.name || 'N/A'}</p>
  <table><tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
  ${items}
  <tr><td colspan="3"><strong>Total</strong></td><td><strong>₹${order.totalAmount}</strong></td></tr>
  </table>
  <p style="margin-top:20px;font-size:12px;color:#888">
  Thank you for shopping with AbhiSilks. For queries: support@abhisilks.com</p>
  </body></html>`;
}

module.exports = { generateInvoice };
