const { Queue, Worker } = require('bullmq');
const { redisConnection } = require('../config/redis');
const Task = require('../models/Task');
const Notification = require('../models/Notification');

const TASK_QUEUE_NAME = 'leadpilot-task-reminders-queue';

let taskQueue = null;
let taskWorker = null;

try {
  taskQueue = new Queue(TASK_QUEUE_NAME, {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
      removeOnComplete: true,
      removeOnFail: 50,
    }
  });

  taskWorker = new Worker(TASK_QUEUE_NAME, async (job) => {
    // Worker logic
  }, { connection: redisConnection });

  taskWorker.on('error', () => {});
} catch (err) {
  // Ignore
}

const scheduleTaskJobs = async (task) => {
  if (process.env.NODE_ENV === 'test') return;
  if (!taskQueue) return;

  try {
    if (task.reminderDate) {
      const delay = new Date(task.reminderDate).getTime() - Date.now();
      if (delay > 0) {
        await taskQueue.add(
          'task-reminder',
          { type: 'reminder', taskId: task._id.toString(), organizationId: task.organizationId.toString() },
          { delay, jobId: `reminder_${task._id}` }
        ).catch(() => {});
      }
    }

    if (task.dueDate) {
      const overdueDelay = new Date(task.dueDate).getTime() - Date.now();
      if (overdueDelay > 0) {
        await taskQueue.add(
          'task-overdue',
          { type: 'overdue_check', taskId: task._id.toString(), organizationId: task.organizationId.toString() },
          { delay: overdueDelay, jobId: `overdue_${task._id}` }
        ).catch(() => {});
      }
    }
  } catch (err) {
    // Non-blocking catch
  }
};

module.exports = { taskQueue, scheduleTaskJobs };
