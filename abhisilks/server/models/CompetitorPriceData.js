// server/models/CompetitorPriceData.js
const mongoose = require('mongoose');

const competitorPriceDataSchema = new mongoose.Schema({
  scrapedAt:   { type: Date, default: Date.now, index: true },
  category:    { type: String, required: true, index: true },
  competitors: [{
    site:             String,
    productName:      String,
    price:            Number,
    url:              String,
    imageUrl:         String,
    similarToProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  }],
  ourAvgPrice:         { type: Number, default: 0 },
  competitorAvgPrice:  { type: Number, default: 0 },
  recommendation:      { type: String, enum: ['overpriced', 'competitive', 'underpriced'], default: 'competitive' },
}, { timestamps: true });

module.exports = mongoose.model('CompetitorPriceData', competitorPriceDataSchema);
