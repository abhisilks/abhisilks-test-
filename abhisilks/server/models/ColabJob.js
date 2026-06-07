// server/models/ColabJob.js
// Queue for GPU jobs processed by Google Colab notebooks.
'use strict';
const mongoose = require('mongoose');

const colabJobSchema = new mongoose.Schema({
  jobType: {
    type: String,
    enum: ['reel_generation', 'ambassador_photo', 'fraud_analysis', 'virtual_tryon', 'nemo_training', 'image_generation'],
    required: true,
  },
  status: {
    type: String,
    enum: ['queued', 'processing', 'completed', 'failed'],
    default: 'queued',
  },
  priority:        { type: Number, default: 2 }, // 1=high, 3=low
  input:           { type: mongoose.Schema.Types.Mixed },
  output:          { type: mongoose.Schema.Types.Mixed },
  colabInstanceId: { type: String },
  queuedAt:        { type: Date, default: Date.now },
  startedAt:       { type: Date },
  completedAt:     { type: Date },
  error:           { type: String },
  retryCount:      { type: Number, default: 0 },
});

module.exports = mongoose.model('ColabJob', colabJobSchema);
