const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [150, 'Task title cannot exceed 150 characters']
  },
  description: {
    type: String,
    trim: true
  },
  taskType: {
    type: String,
    enum: ['Call', 'Email', 'Meeting', 'Follow-up', 'General task'],
    default: 'Follow-up',
    index: true
  },
  relatedLead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    index: true
  },
  relatedCustomer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    index: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Assigned user is required'],
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Created by user is required']
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
    default: 'pending',
    index: true
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
    index: true
  },
  reminderDate: {
    type: Date,
    index: true
  },
  completionDate: {
    type: Date
  },
  meetingDetails: {
    location: { type: String, trim: true },
    meetingUrl: { type: String, trim: true },
    durationMinutes: { type: Number, default: 30 }
  },
  notes: [{
    content: { type: String, required: true },
    noteType: { type: String, enum: ['general', 'call_note', 'meeting_note'], default: 'general' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  reminderSent: {
    type: Boolean,
    default: false
  },
  overdueAlertSent: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

taskSchema.index({ organizationId: 1, assignedTo: 1, status: 1 });
taskSchema.index({ organizationId: 1, dueDate: 1 });
taskSchema.index({ organizationId: 1, relatedLead: 1 });

module.exports = mongoose.model('Task', taskSchema);
