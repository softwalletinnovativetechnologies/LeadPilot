const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient user is required'],
    index: true
  },
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    trim: true
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    trim: true
  },
  type: {
    type: String,
    enum: ['task_reminder', 'task_overdue', 'task_assigned', 'meeting_scheduled', 'general'],
    default: 'general',
    index: true
  },
  relatedTaskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    index: true
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  deduplicationKey: {
    type: String,
    index: true
  }
}, { timestamps: true });

notificationSchema.index({ organizationId: 1, recipient: 1, isRead: 1 });
notificationSchema.index({ deduplicationKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Notification', notificationSchema);
