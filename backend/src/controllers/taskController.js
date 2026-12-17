const Task = require('../models/Task');
const Lead = require('../models/Lead');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { scheduleTaskJobs } = require('../jobs/taskQueue');

// @desc    Create a new task
// @route   POST /api/v1/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      taskType,
      relatedLead,
      relatedCustomer,
      assignedTo,
      priority,
      dueDate,
      reminderDate,
      meetingDetails
    } = req.body;

    const organizationId = req.organizationId;

    if (!title || !dueDate || !assignedTo) {
      return res.status(400).json({ success: false, message: 'Please provide title, due date, and assigned user' });
    }

    const assignee = await User.findOne({ _id: assignedTo, organizationId });
    if (!assignee) {
      return res.status(400).json({ success: false, message: 'Assigned user does not belong to your organization' });
    }

    if (relatedLead) {
      const lead = await Lead.findOne({ _id: relatedLead, organizationId });
      if (!lead) {
        return res.status(400).json({ success: false, message: 'Related lead not found in your organization' });
      }

      lead.activityHistory.push({
        action: 'TASK_CREATED',
        details: `Task created: "${title}" (${taskType || 'Follow-up'}) assigned to ${assignee.name}`,
        performedBy: req.user._id,
        timestamp: new Date()
      });
      await lead.save();
    }

    const task = await Task.create({
      organizationId,
      title,
      description,
      taskType: taskType || 'Follow-up',
      relatedLead: relatedLead || null,
      relatedCustomer: relatedCustomer || null,
      assignedTo,
      createdBy: req.user._id,
      priority: priority || 'medium',
      dueDate,
      reminderDate: reminderDate || null,
      meetingDetails: meetingDetails || {}
    });

    await scheduleTaskJobs(task);

    if (assignedTo.toString() !== req.user._id.toString()) {
      await Notification.create({
        organizationId,
        recipient: assignedTo,
        title: `New Task Assigned: ${title}`,
        message: `${req.user.name} assigned you a new ${task.taskType} task due on ${new Date(dueDate).toLocaleString()}.`,
        type: 'task_assigned',
        relatedTaskId: task._id
      });

      if (global.io) {
        global.io.to(organizationId.toString()).emit('notification_new', {
          recipient: assignedTo.toString(),
          title: `New Task Assigned: ${title}`,
          message: `${req.user.name} assigned you a new task.`,
          type: 'task_assigned',
          relatedTaskId: task._id
        });
      }
    }

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus');

    if (global.io) {
      global.io.to(organizationId.toString()).emit('task_created', populatedTask);
    }

    res.status(201).json({ success: true, data: populatedTask });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all tasks for organization
// @route   GET /api/v1/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const { status, taskType, assignedTo, priority, view, leadId, search } = req.query;

    let query = { organizationId };

    if (status) query.status = status;
    if (taskType) query.taskType = taskType;
    if (assignedTo) query.assignedTo = assignedTo;
    if (priority) query.priority = priority;
    if (leadId) query.relatedLead = leadId;

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const now = new Date();

    if (view === 'upcoming') {
      query.dueDate = { $gte: now };
      query.status = { $in: ['pending', 'in_progress'] };
    } else if (view === 'overdue') {
      query.dueDate = { $lt: now };
      query.status = { $in: ['pending', 'in_progress'] };
    } else if (view === 'completed') {
      query.status = 'completed';
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus')
      .sort({ dueDate: 1 });

    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task by ID
// @route   GET /api/v1/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, organizationId: req.organizationId })
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus notes activityHistory');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/v1/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    let task = await Task.findOne({ _id: req.params.id, organizationId });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const {
      title,
      description,
      taskType,
      assignedTo,
      priority,
      status,
      dueDate,
      reminderDate,
      meetingDetails
    } = req.body;

    if (assignedTo && assignedTo !== task.assignedTo.toString()) {
      const assignee = await User.findOne({ _id: assignedTo, organizationId });
      if (!assignee) {
        return res.status(400).json({ success: false, message: 'Assigned user does not belong to your organization' });
      }
      task.assignedTo = assignedTo;
    }

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (taskType) task.taskType = taskType;
    if (priority) task.priority = priority;
    if (dueDate) task.dueDate = dueDate;
    if (reminderDate !== undefined) task.reminderDate = reminderDate;
    if (meetingDetails) task.meetingDetails = { ...task.meetingDetails, ...meetingDetails };

    if (status && status !== task.status) {
      task.status = status;
      if (status === 'completed') {
        task.completionDate = new Date();
      }
    }

    await task.save();
    await scheduleTaskJobs(task);

    const updatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus');

    if (global.io) {
      global.io.to(organizationId.toString()).emit('task_updated', updatedTask);
    }

    res.status(200).json({ success: true, data: updatedTask });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/v1/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, organizationId: req.organizationId });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    await task.deleteOne();

    if (global.io) {
      global.io.to(req.organizationId.toString()).emit('task_deleted', { taskId: req.params.id });
    }

    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark task complete
// @route   PATCH /api/v1/tasks/:id/complete
// @access  Private
const markTaskComplete = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, organizationId: req.organizationId });

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    task.status = 'completed';
    task.completionDate = new Date();
    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus');

    if (global.io) {
      global.io.to(req.organizationId.toString()).emit('task_updated', populatedTask);
    }

    res.status(200).json({ success: true, data: populatedTask });
  } catch (error) {
    next(error);
  }
};

// @desc    Reschedule task
// @route   PATCH /api/v1/tasks/:id/reschedule
// @access  Private
const rescheduleTask = async (req, res, next) => {
  try {
    const { dueDate, reminderDate } = req.body;
    if (!dueDate) {
      return res.status(400).json({ success: false, message: 'New due date is required for rescheduling' });
    }

    const task = await Task.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    task.dueDate = dueDate;
    if (reminderDate !== undefined) task.reminderDate = reminderDate;
    task.reminderSent = false;
    task.overdueAlertSent = false;
    await task.save();

    await scheduleTaskJobs(task);

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus');

    if (global.io) {
      global.io.to(req.organizationId.toString()).emit('task_updated', populatedTask);
    }

    res.status(200).json({ success: true, data: populatedTask });
  } catch (error) {
    next(error);
  }
};

// @desc    Add call or meeting note to task / lead interaction history
// @route   POST /api/v1/tasks/:id/notes
// @access  Private
const addTaskNote = async (req, res, next) => {
  try {
    const { content, noteType } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Note content is required' });
    }

    const task = await Task.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const nType = noteType || 'general';
    task.notes.push({
      content,
      noteType: nType,
      createdBy: req.user._id,
      createdAt: new Date()
    });
    await task.save();

    if (task.relatedLead) {
      const lead = await Lead.findOne({ _id: task.relatedLead, organizationId: req.organizationId });
      if (lead) {
        lead.notes.push({
          content: `[Task: ${task.title}] ${content}`,
          createdBy: req.user._id,
          createdAt: new Date()
        });
        lead.activityHistory.push({
          action: nType === 'call_note' ? 'CALL_LOGGED' : nType === 'meeting_note' ? 'MEETING_LOGGED' : 'TASK_NOTE_ADDED',
          details: `Note added on task "${task.title}": ${content.substring(0, 80)}...`,
          performedBy: req.user._id,
          timestamp: new Date()
        });
        await lead.save();
      }
    }

    const updatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('createdBy', 'name email avatar')
      .populate('relatedLead', 'name companyName email phone leadStatus');

    res.status(200).json({ success: true, data: updatedTask });
  } catch (error) {
    next(error);
  }
};

// @desc    Get notifications for user
// @route   GET /api/v1/tasks/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      organizationId: req.organizationId,
      recipient: req.user._id
    })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({
      organizationId: req.organizationId,
      recipient: req.user._id,
      isRead: false
    });

    res.status(200).json({ success: true, unreadCount, data: notifications });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark notification as read
// @route   PATCH /api/v1/tasks/notifications/:id/read
// @access  Private
const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      organizationId: req.organizationId,
      recipient: req.user._id
    });

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all notifications read
// @route   PATCH /api/v1/tasks/notifications/read-all
// @access  Private
const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { organizationId: req.organizationId, recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  markTaskComplete,
  rescheduleTask,
  addTaskNote,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
