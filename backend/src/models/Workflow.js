const mongoose = require('mongoose');

const workflowSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Workflow name is required'],
    trim: true,
    maxlength: [150, 'Workflow name cannot exceed 150 characters']
  },
  description: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['DRAFT', 'ACTIVE', 'PAUSED', 'FAILED'],
    default: 'DRAFT',
    index: true
  },
  triggerType: {
    type: String,
    enum: [
      'LEAD_CREATED',
      'LEAD_UPDATED',
      'LEAD_ASSIGNED',
      'LEAD_STAGE_CHANGED',
      'LEAD_SCORE_CHANGED',
      'TASK_CREATED',
      'TASK_COMPLETED',
      'SCHEDULED_TRIGGER'
    ],
    required: [true, 'Trigger type is required']
  },
  triggerConfig: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  nodes: {
    type: Array,
    default: []
  },
  edges: {
    type: Array,
    default: []
  },
  executionCount: {
    type: Number,
    default: 0
  },
  lastExecutionStatus: {
    type: String,
    enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'NONE'],
    default: 'NONE'
  },
  lastExecutedAt: {
    type: Date
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

workflowSchema.index({ organizationId: 1, status: 1 });
workflowSchema.index({ organizationId: 1, triggerType: 1 });

module.exports = mongoose.model('Workflow', workflowSchema);
