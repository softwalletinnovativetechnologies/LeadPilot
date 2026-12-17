const mongoose = require('mongoose');

const paymentHistorySchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription'
  },
  razorpayOrderId: {
    type: String,
    required: true
  },
  razorpayPaymentId: {
    type: String,
    default: ''
  },
  razorpaySignature: {
    type: String,
    default: ''
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  status: {
    type: String,
    enum: ['created', 'authorized', 'captured', 'failed', 'refunded'],
    default: 'created'
  },
  method: {
    type: String,
    default: ''
  },
  errorDescription: {
    type: String,
    default: ''
  }
}, { timestamps: true });

paymentHistorySchema.index({ organizationId: 1 });
paymentHistorySchema.index({ razorpayOrderId: 1 });

module.exports = mongoose.model('PaymentHistory', paymentHistorySchema);
