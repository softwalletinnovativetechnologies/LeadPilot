const mongoose = require('mongoose');

const pipelineStageSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  label: {
    type: String,
    required: true,
    trim: true
  },
  order: {
    type: Number,
    required: true,
    default: 0
  },
  probability: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    default: 10
  },
  color: {
    type: String,
    default: 'slate'
  },
  isClosedWon: {
    type: Boolean,
    default: false
  },
  isClosedLost: {
    type: Boolean,
    default: false
  }
});

const pipelineConfigSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    unique: true,
    index: true
  },
  stages: [pipelineStageSchema]
}, { timestamps: true });

pipelineConfigSchema.statics.getDefaultStages = function() {
  return [
    { key: 'new', label: 'New', order: 1, probability: 10, color: 'blue', isClosedWon: false, isClosedLost: false },
    { key: 'contacted', label: 'Contacted', order: 2, probability: 25, color: 'indigo', isClosedWon: false, isClosedLost: false },
    { key: 'qualified', label: 'Qualified', order: 3, probability: 50, color: 'purple', isClosedWon: false, isClosedLost: false },
    { key: 'proposal', label: 'Proposal', order: 4, probability: 70, color: 'amber', isClosedWon: false, isClosedLost: false },
    { key: 'negotiation', label: 'Negotiation', order: 5, probability: 90, color: 'orange', isClosedWon: false, isClosedLost: false },
    { key: 'won', label: 'Won', order: 6, probability: 100, color: 'emerald', isClosedWon: true, isClosedLost: false },
    { key: 'lost', label: 'Lost', order: 7, probability: 0, color: 'rose', isClosedWon: false, isClosedLost: true }
  ];
};

module.exports = mongoose.model('PipelineConfig', pipelineConfigSchema);
