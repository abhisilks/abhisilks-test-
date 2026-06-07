// server/controllers/termsController.js
const Terms = require('../models/Terms');
const { getOrCreateTerms } = require('../services/termsService');

// GET /api/terms
const getTerms = async (req, res, next) => {
  try {
    const terms = await getOrCreateTerms();
    return res.json(terms);
  } catch (err) { next(err); }
};

// PUT /api/terms  (admin)
const updateTerms = async (req, res, next) => {
  try {
    const { content, version } = req.body;
    let terms = await Terms.findOne().sort({ updatedAt: -1 });
    if (!terms) terms = new Terms({});
    if (content) terms.content = content;
    if (version) terms.version = version;
    terms.updatedAt = new Date();
    await terms.save();
    return res.json(terms);
  } catch (err) { next(err); }
};

module.exports = { getTerms, updateTerms };
