// server/services/knowledgeService.js
// CRUD + search for knowledge base entries. Feeds agent context window.
const KnowledgeEntry = require('../models/KnowledgeEntry');
const logger = require('../utils/logger');

// ── Search knowledge base ─────────────────────────────────────────────────────
async function search({ query, language = 'en', category, limit = 5 }) {
  const filter = { isActive: true };
  if (category) filter.category = category;

  let entries = [];

  // Try full-text search first
  if (query) {
    try {
      entries = await KnowledgeEntry.find(
        { ...filter, $text: { $search: query } },
        { score: { $meta: 'textScore' } }
      ).sort({ score: { $meta: 'textScore' } }).limit(limit).lean();
    } catch {
      // Fallback to regex if text index not ready
      entries = await KnowledgeEntry.find({
        ...filter,
        $or: [
          { question: { $regex: query, $options: 'i' } },
          { answer:   { $regex: query, $options: 'i' } },
          { keywords: { $in: [new RegExp(query, 'i')] } },
        ],
      }).limit(limit).lean();
    }
  } else {
    entries = await KnowledgeEntry.find(filter)
      .sort({ usageCount: -1 })
      .limit(limit)
      .lean();
  }

  return entries;
}

// ── Get entries by category ───────────────────────────────────────────────────
async function getByCategory(category) {
  return KnowledgeEntry.find({ category, isActive: true }).sort({ usageCount: -1 }).lean();
}

// ── Create entry ──────────────────────────────────────────────────────────────
async function create(data) {
  const entry = await KnowledgeEntry.create({ ...data, updatedAt: new Date() });
  logger.info(`[Knowledge] Created: ${entry.question.slice(0, 60)}`);
  return entry;
}

// ── Update entry ──────────────────────────────────────────────────────────────
async function update(id, data) {
  return KnowledgeEntry.findByIdAndUpdate(id, { ...data, updatedAt: new Date() }, { new: true });
}

// ── Deactivate (never hard delete) ───────────────────────────────────────────
async function deactivate(id) {
  return KnowledgeEntry.findByIdAndUpdate(id, { isActive: false, updatedAt: new Date() }, { new: true });
}

// ── Bulk import from onyx MCP ─────────────────────────────────────────────────
async function bulkImportFromOnyx(entries) {
  const results = { created: 0, updated: 0, errors: 0 };
  for (const e of entries) {
    try {
      const existing = e.onyxId
        ? await KnowledgeEntry.findOne({ onyxId: e.onyxId })
        : null;

      if (existing) {
        await KnowledgeEntry.findByIdAndUpdate(existing._id, { ...e, onyxSyncedAt: new Date(), updatedAt: new Date() });
        results.updated++;
      } else {
        await KnowledgeEntry.create({ ...e, onyxSyncedAt: new Date() });
        results.created++;
      }
    } catch (err) {
      logger.error(`[Knowledge] Bulk import error: ${err.message}`);
      results.errors++;
    }
  }
  logger.info(`[Knowledge] Onyx import: +${results.created} created, ${results.updated} updated, ${results.errors} errors`);
  return results;
}

// ── searchKnowledge alias (used by agentService) ─────────────────────────────
async function searchKnowledge(message, language = 'en') {
  try {
    const results = await search({ query: message, language, limit: 5 });
    return results.map(e => {
      const answer =
        language === 'hi' && e.answerHi ? e.answerHi :
        language === 'te' && e.answerTe ? e.answerTe :
        e.answer;
      return { content: answer || e.answer, score: e._id };
    });
  } catch (err) {
    logger.warn(`[Knowledge] searchKnowledge failed: ${err.message}`);
    return [];
  }
}

// ── Sync product to knowledge base (fire-and-forget) ─────────────────────────
async function syncProduct(product) {
  try {
    if (!product || !product.title) return;
    const question = `What is ${product.title}?`;
    const answer   = [
      product.description || '',
      product.price ? `Price: ₹${product.price}` : '',
      product.category ? `Category: ${product.category}` : '',
      product.stock !== undefined ? `Availability: ${product.stock > 0 ? 'In stock' : 'Out of stock'}` : '',
    ].filter(Boolean).join('. ');

    await KnowledgeEntry.findOneAndUpdate(
      { productRef: product._id },
      { question, answer, category: 'product', productRef: product._id, isActive: true, updatedAt: new Date() },
      { upsert: true }
    );
  } catch (err) {
    logger.warn(`[Knowledge] syncProduct failed: ${err.message}`);
  }
}

// ── Sync weaver to knowledge base (fire-and-forget) ───────────────────────────
async function syncWeaver(weaver) {
  try {
    if (!weaver || !weaver.name) return;
    const question = `Who is the weaver ${weaver.name}?`;
    const answer   = [
      weaver.bio || weaver.description || '',
      weaver.location ? `Location: ${weaver.location}` : '',
      weaver.specialization ? `Specialization: ${weaver.specialization}` : '',
    ].filter(Boolean).join('. ');

    await KnowledgeEntry.findOneAndUpdate(
      { weaverRef: weaver._id },
      { question, answer, category: 'weaver', weaverRef: weaver._id, isActive: true, updatedAt: new Date() },
      { upsert: true }
    );
  } catch (err) {
    logger.warn(`[Knowledge] syncWeaver failed: ${err.message}`);
  }
}

module.exports = { search, searchKnowledge, syncProduct, syncWeaver, getByCategory, create, update, deactivate, bulkImportFromOnyx };
