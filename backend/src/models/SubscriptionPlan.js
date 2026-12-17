const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Plan name is required'],
    unique: true,
    enum: ['STARTER', 'GROWTH', 'PROFESSIONAL', 'free', 'pro', 'enterprise']
  },
  displayName: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    default: 0
  },
  interval: {
    type: String,
    enum: ['monthly', 'annual'],
    default: 'monthly'
  },
  features: [{
    type: String
  }],
  limits: {
    maxUsers: { type: Number, default: 5 },
    maxLeads: { type: Number, default: 500 },
    storageLimitMB: { type: Number, default: 1024 }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

subscriptionPlanSchema.index({ name: 1 });

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);

