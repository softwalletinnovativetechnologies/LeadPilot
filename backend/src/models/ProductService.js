const mongoose = require('mongoose');

const productServiceSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Product/Service name is required'],
    trim: true
  },
  sku: {
    type: String,
    trim: true,
    index: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    trim: true
  },
  unitPrice: {
    type: Number,
    required: [true, 'Unit price is required'],
    default: 0
  },
  unit: {
    type: String,
    default: 'unit', // unit, hour, license, project, month
    trim: true
  },
  taxRate: {
    type: Number,
    default: 0 // percentage e.g. 10 for 10%
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

productServiceSchema.index({ organizationId: 1, name: 1 });

module.exports = mongoose.model('ProductService', productServiceSchema);
