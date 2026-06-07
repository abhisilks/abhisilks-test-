// server/models/MediaCampaign.js
// Each generated reel/post is tracked here.
// The media pipeline (ArcReel + n8n) reads/writes this collection.
const mongoose = require('mongoose');

const mediaCampaignSchema = new mongoose.Schema({
  productId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  weaverId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Weaver' },
  type:        { type: String, enum: ['reel','post','story','short'], default: 'reel' },
  platform:    { type: String, enum: ['instagram','youtube','whatsapp','all'], default: 'instagram' },
  // Content
  hook:        { type: String, default: '' },       // first 3 seconds script
  script:      { type: String, default: '' },       // full video script
  caption:     { type: String, default: '' },
  hashtags:    [{ type: String }],
  language:    { type: String, enum: ['en','hi','te','all'], default: 'en' },
  // Media files
  rawImages:   [{ type: String }],                  // input images
  videoPath:   { type: String, default: '' },       // final rendered video
  thumbnailPath:{ type: String, default: '' },
  // Pipeline status
  status: {
    type: String,
    enum: ['draft','generating','qc_pending','qc_failed','approval_pending','approved','posting','posted','post_failed','rejected','failed'],
    default: 'draft',
  },
  qcScore:     { type: Number, default: 0 },        // 0-100
  qcNotes:     { type: String, default: '' },
  // Approval
  approvedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt:  { type: Date },
  rejectedReason: { type: String, default: '' },
  // Post data
  postedAt:    { type: Date },
  postUrl:     { type: String, default: '' },
  // Analytics (filled by n8n after posting)
  views:       { type: Number, default: 0 },
  likes:       { type: Number, default: 0 },
  shares:      { type: Number, default: 0 },
  saves:       { type: Number, default: 0 },
  dmCount:     { type: Number, default: 0 },
  analyticsUpdatedAt: { type: Date },
  createdAt:   { type: Date, default: Date.now },
  updatedAt:   { type: Date, default: Date.now },
});

mediaCampaignSchema.index({ status: 1 });
mediaCampaignSchema.index({ productId: 1 });
mediaCampaignSchema.index({ createdAt: -1 });
module.exports = mongoose.model('MediaCampaign', mediaCampaignSchema);
