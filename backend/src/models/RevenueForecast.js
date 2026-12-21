const mongoose = require('mongoose');

const revenueForecastSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  forecastPeriod: {
    type: String,
    enum: ['current_month', 'next_3_months', 'next_6_months', 'current_quarter', 'next_quarter', 'current_financial_year', 'custom'],
    default: 'current_month',
    index: true
  },
  periodStart: {
    type: Date,
    required: true
  },
  periodEnd: {
    type: Date,
    required: true
  },
  forecastType: {
    type: String,
    enum: ['overview', 'monthly', 'quarterly', 'annual', 'scenario', 'trend', 'accuracy'],
    default: 'overview',
    index: true
  },
  expectedRevenue: {
    type: Number,
    default: 0
  },
  bestCaseRevenue: {
    type: Number,
    default: 0
  },
  worstCaseRevenue: {
    type: Number,
    default: 0
  },
  actualRevenue: {
    type: Number,
    default: 0
  },
  variance: {
    type: Number,
    default: 0
  },
  forecastAccuracy: {
    type: Number,
    default: 0
  },
  assumptions: {
    bestCaseMultiplier: { type: Number, default: 1.25 },
    expectedCaseProbabilityWeighting: { type: Boolean, default: true },
    worstCaseMultiplier: { type: Number, default: 0.65 },
    winRateUsed: { type: Number, default: 0 }
  },
  contributingDealsCount: {
    type: Number,
    default: 0
  },
  contributingDeals: [{
    dealId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
    dealName: { type: String },
    amount: { type: Number },
    probability: { type: Number },
    expectedRevenue: { type: Number },
    expectedClosingDate: { type: Date }
  }],
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  generatedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, { timestamps: true });

revenueForecastSchema.index({ organizationId: 1, forecastPeriod: 1, forecastType: 1 });
revenueForecastSchema.index({ organizationId: 1, generatedAt: -1 });

module.exports = mongoose.model('RevenueForecast', revenueForecastSchema);
