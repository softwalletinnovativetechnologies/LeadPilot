const mongoose = require('mongoose');

const proposalActivitySchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  proposalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Proposal',
    required: [true, 'Proposal ID is required'],
    index: true
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    trim: true
  },
  details: {
    type: String,
    trim: true
  },
  ipAddress: {
    type: String,
    trim: true
  },
  userAgent: {
    type: String,
    trim: true
  },
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

proposalActivitySchema.index({ organizationId: 1, proposalId: 1, timestamp: -1 });

module.exports = mongoose.model('ProposalActivity', proposalActivitySchema);
