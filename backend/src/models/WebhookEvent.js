const mongoose = require('mongoose');

const webhookEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true
  },
  eventType: {
    type: String,
    required: true
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  processedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

webhookEventSchema.index({ eventId: 1 });

module.exports = mongoose.model('WebhookEvent', webhookEventSchema);
