// server/services/inventoryWatcherService.js
// Cron every 6h — checks all product stock, alerts owner when below threshold.
// Rules: B-4 (never confirm 0-stock), A-1 (stock alerts pre-approved)
const Product = require('../models/Product');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

const DEFAULT_LOW_STOCK_THRESHOLD = parseInt(process.env.LOW_STOCK_THRESHOLD) || 3;

// ── Run inventory check ───────────────────────────────────────────────────────
async function runInventoryCheck() {
  logger.info('[InventoryWatcher] Running stock check…');

  const [lowStock, outOfStock] = await Promise.all([
    Product.find({ stock: { $gt: 0, $lte: DEFAULT_LOW_STOCK_THRESHOLD } })
      .select('title category stock')
      .lean(),
    Product.find({ stock: 0 })
      .select('title category stock')
      .lean(),
  ]);

  const issues = [];

  if (outOfStock.length > 0) {
    issues.push(`🔴 *Out of Stock (${outOfStock.length}):*\n${outOfStock.map(p => `• ${p.title} [${p.category}]`).join('\n')}`);
  }

  if (lowStock.length > 0) {
    issues.push(`🟡 *Low Stock (${lowStock.length}):*\n${lowStock.map(p => `• ${p.title} [${p.category}] — ${p.stock} left`).join('\n')}`);
  }

  if (issues.length === 0) {
    logger.info('[InventoryWatcher] All stock levels healthy');
    return { alertSent: false, outOfStock: 0, lowStock: 0 };
  }

  const message = `📦 *AbhiSilks Inventory Alert*\n\n${issues.join('\n\n')}\n\nPlease restock or update listings.`;
  await sendAdminAlert(message);

  logger.info(`[InventoryWatcher] Alert sent — ${outOfStock.length} OOS, ${lowStock.length} low`);
  return { alertSent: true, outOfStock: outOfStock.length, lowStock: lowStock.length };
}

// ── Check a single product (called when stock decrements after order) ─────────
async function checkSingleProduct(productId) {
  const product = await Product.findById(productId).select('title category stock').lean();
  if (!product) return;

  if (product.stock === 0) {
    await sendAdminAlert(`🔴 *Stock Alert: Out of Stock*\n\n${product.title} [${product.category}] just went out of stock.`);
  } else if (product.stock <= DEFAULT_LOW_STOCK_THRESHOLD) {
    await sendAdminAlert(`🟡 *Stock Alert: Low Stock*\n\n${product.title} [${product.category}] — only ${product.stock} remaining.`);
  }
}

module.exports = { runInventoryCheck, checkSingleProduct };
