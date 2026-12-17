const mongoose = require('mongoose');

const invoiceRecordSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription'
  },
  invoiceNumber: {
    type: String,
    required: true,
    unique: true
  },
  amountDue: {
    type: Number,
    required: true
  },
  amountPaid: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  status: {
    type: String,
    enum: ['draft', 'open', 'paid', 'void', 'uncollectible'],
    default: 'paid'
  },
  invoiceDate: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: true
  },
  hostedInvoiceUrl: {
    type: String,
    default: ''
  }
}, { timestamps: true });

invoiceRecordSchema.index({ organizationId: 1 });
invoiceRecordSchema.index({ invoiceNumber: 1 });

module.exports = mongoose.model('InvoiceRecord', invoiceRecordSchema);
