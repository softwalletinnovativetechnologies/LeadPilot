const express = require('express');
const router = express.Router();
const {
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
} = require('../../controllers/taskController');
const { protect } = require('../../middleware/auth');

router.use(protect);

router.route('/notifications/read-all')
  .patch(markAllNotificationsRead);

router.route('/notifications')
  .get(getNotifications);

router.route('/notifications/:id/read')
  .patch(markNotificationRead);

router.route('/')
  .get(getTasks)
  .post(createTask);

router.route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);

router.route('/:id/complete')
  .patch(markTaskComplete);

router.route('/:id/reschedule')
  .patch(rescheduleTask);

router.route('/:id/notes')
  .post(addTaskNote);

module.exports = router;
