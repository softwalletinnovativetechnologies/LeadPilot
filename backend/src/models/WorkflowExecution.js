const mongoose = require('mongoose');

const workflowExecutionSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  workflowId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workflow',
    required: [true, 'Workflow ID is required'],
    index: true
  },
  triggerEvent: {
    type: String,
    required: true
  },
  relatedLeadId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    index: true
  },
  status: {
    type: String,
    enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'],
    default: 'PENDING',
    index: true
  },
  currentNodeId: {
    type: String
  },
  executionLogs: [{
    nodeId: { type: String },
    nodeType: { type: String },
    nodeLabel: { type: String },
    status: { type: String, enum: ['SUCCESS', 'FAILED', 'SKIPPED', 'RUNNING'] },
    output: { type: mongoose.Schema.Types.Mixed },
    error: { type: String },
    timestamp: { type: Date, default: Date.now }
  }],
  actionResults: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  errorDetails: {
    message: { type: String },
    stack: { type: String },
    nodeId: { type: String }
  },
  retryCount: {
    type: Number,
    default: 0
  },
  startedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  completedAt: {
    type: Date
  }
}, { timestamps: true });

workflowExecutionSchema.index({ organizationId: 1, workflowId: 1, status: 1 });
workflowExecutionSchema.index({ organizationId: 1, startedAt: -1 });

module.exports = mongoose.model('WorkflowExecution', workflowExecutionSchema);
