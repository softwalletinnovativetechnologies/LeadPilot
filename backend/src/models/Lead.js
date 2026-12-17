const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Lead name is required'],
    trim: true
  },
  companyName: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  normalizedEmail: {
    type: String,
    trim: true,
    lowercase: true,
    index: true
  },
  phone: {
    type: String,
    trim: true
  },
  normalizedPhone: {
    type: String,
    trim: true,
    index: true
  },
  alternatePhone: {
    type: String,
    trim: true
  },
  website: {
    type: String,
    trim: true
  },
  industry: {
    type: String,
    trim: true
  },
  designation: {
    type: String,
    trim: true
  },
  leadSource: {
    type: String,
    enum: ['website', 'referral', 'linkedin', 'cold_outreach', 'advertisement', 'event', 'partner', 'other'],
    default: 'website'
  },
  source: {
    type: String,
    trim: true
  },
  leadStatus: {
    type: String,
    default: 'new',
    index: true
  },
  status: {
    type: String,
    trim: true
  },
  interestedProductService: {
    type: String,
    trim: true
  },
  expectedDealValue: {
    type: Number,
    default: 0
  },
  value: {
    type: Number,
    default: 0
  },
  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: 10
  },
  expectedClosingDate: {
    type: Date
  },
  wonReason: {
    type: String,
    trim: true
  },
  lostReason: {
    type: String,
    trim: true
  },
  isConverted: {
    type: Boolean,
    default: false
  },
  convertedAt: {
    type: Date
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    index: true
  },
  assignedSalesRepresentative: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  notes: [{
    content: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  activityHistory: [{
    action: { type: String, required: true },
    details: { type: String },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    timestamp: { type: Date, default: Date.now }
  }],
  tags: [String],
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastContactedDate: {
    type: Date
  },
  aiScore: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

leadSchema.index({ organizationId: 1, normalizedEmail: 1 });
leadSchema.index({ organizationId: 1, normalizedPhone: 1 });
leadSchema.index({ organizationId: 1, leadStatus: 1 });
leadSchema.index({ organizationId: 1, leadSource: 1 });
leadSchema.index({ organizationId: 1, priority: 1 });
leadSchema.index({ organizationId: 1, assignedSalesRepresentative: 1 });
leadSchema.index({ organizationId: 1, createdAt: -1 });

module.exports = mongoose.model('Lead', leadSchema);


