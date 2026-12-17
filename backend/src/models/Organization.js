const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    maxlength: [100, 'Organization name cannot exceed 100 characters']
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  subscriptionPlan: {
    type: String,
    enum: ['STARTER', 'GROWTH', 'PROFESSIONAL', 'starter', 'growth', 'professional', 'free', 'pro', 'enterprise'],
    default: 'STARTER'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  settings: {
    timezone: { type: String, default: 'UTC' },
    currency: { type: String, default: 'INR' },
    leadAssignmentMode: { type: String, enum: ['round_robin', 'manual', 'ai_match'], default: 'round_robin' }
  }
}, { timestamps: true });

organizationSchema.index({ slug: 1 });

module.exports = mongoose.model('Organization', organizationSchema);


