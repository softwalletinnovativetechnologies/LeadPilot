const mongoose = require('mongoose');

const proposalItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductService'
  },
  name: {
    type: String,
    required: [true, 'Item name is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  unitPrice: {
    type: Number,
    required: [true, 'Unit price is required'],
    default: 0
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    default: 1,
    min: 0.01
  },
  discountType: {
    type: String,
    enum: ['percentage', 'fixed'],
    default: 'percentage'
  },
  discountValue: {
    type: Number,
    default: 0,
    min: 0
  },
  taxRate: {
    type: Number,
    default: 0,
    min: 0
  },
  subtotal: {
    type: Number,
    default: 0
  },
  taxAmount: {
    type: Number,
    default: 0
  },
  total: {
    type: Number,
    default: 0
  }
});

const proposalSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  proposalNumber: {
    type: String,
    required: [true, 'Proposal number is required'],
    trim: true
  },
  title: {
    type: String,
    required: [true, 'Proposal title is required'],
    trim: true
  },
  version: {
    type: Number,
    default: 1
  },
  parentProposalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Proposal',
    default: null
  },
  linkTo: {
    type: String,
    enum: ['Lead', 'Customer'],
    default: 'Lead'
  },
  leadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    index: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead', // Or customer reference if separate
    index: true
  },
  items: [proposalItemSchema],
  subtotal: {
    type: Number,
    required: true,
    default: 0
  },
  totalDiscount: {
    type: Number,
    default: 0
  },
  totalTax: {
    type: Number,
    required: true,
    default: 0
  },
  finalAmount: {
    type: Number,
    required: true,
    default: 0
  },
  validityDate: {
    type: Date,
    required: [true, 'Validity date is required']
  },
  termsAndConditions: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['Draft', 'Sent', 'Viewed', 'Accepted', 'Rejected', 'Expired'],
    default: 'Draft',
    index: true
  },
  publicToken: {
    type: String,
    unique: true,
    index: true,
    sparse: true
  },
  tokenExpiresAt: {
    type: Date
  },
  sentAt: {
    type: Date
  },
  acceptedAt: {
    type: Date
  },
  rejectedAt: {
    type: Date
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

proposalSchema.index({ organizationId: 1, proposalNumber: 1 });
proposalSchema.index({ organizationId: 1, status: 1 });
proposalSchema.index({ organizationId: 1, leadId: 1 });

module.exports = mongoose.model('Proposal', proposalSchema);
