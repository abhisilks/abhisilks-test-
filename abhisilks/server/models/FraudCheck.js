// server/models/FraudCheck.js
// Return fraud analysis — miniCPM-V vision + YOLO object detection results.
// Rules: B-1 (fraud score is info only — owner always decides), A-2 (no auto-approve)
const mongoose = require('mongoose');

const fraudCheckSchema = new mongoose.Schema({
  returnId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Return', required: true },
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Pipeline status
  status: {
    type: String,
    enum: ['queued', 'processing', 'completed', 'failed'],
    default: 'queued',
  },

  // Video analysis
  framesAnalyzed:       { type: Number, default: 0 },
  videoPath:            { type: String, default: '' },

  // miniCPM-V results (vision model analysis)
  miniCpmScore:         { type: Number, default: 0, min: 0, max: 100 },
  miniCpmFindings:      { type: String, default: '' },   // text summary
  miniCpmFlags:         [{ type: String }],              // list of specific issues found

  // YOLO results (object detection)
  yoloScore:            { type: Number, default: 0, min: 0, max: 100 },
  yoloObjectsDetected:  [{ type: String }],              // objects found in video
  yoloFlags:            [{ type: String }],              // suspicious items flagged

  // Combined fraud score (weighted average: miniCPM 60%, YOLO 40%)
  fraudScore:           { type: Number, default: 0, min: 0, max: 100 },
  fraudLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'low',
  },

  // Summary for owner dashboard
  summary:              { type: String, default: '' },

  // Raw model outputs (for audit)
  rawMiniCpmOutput:     { type: mongoose.Schema.Types.Mixed, default: {} },
  rawYoloOutput:        { type: mongoose.Schema.Types.Mixed, default: {} },

  // Owner decision (ALWAYS owner — fraud score is advisory only, B-1)
  ownerDecision:        { type: String, enum: ['', 'approved', 'rejected'], default: '' },
  ownerDecidedAt:       { type: Date },
  ownerNotes:           { type: String, default: '' },

  processingStartedAt:  { type: Date },
  processingFinishedAt: { type: Date },
  error:                { type: String, default: '' },

  createdAt:            { type: Date, default: Date.now },
  updatedAt:            { type: Date, default: Date.now },
});

fraudCheckSchema.index({ returnId: 1 });
fraudCheckSchema.index({ status: 1 });
fraudCheckSchema.index({ fraudLevel: 1 });
fraudCheckSchema.index({ createdAt: -1 });

module.exports = mongoose.model('FraudCheck', fraudCheckSchema);
