const express = require('express');
const { getTaskActivities } = require('../controllers/activityController');
const {
  addTaskComment,
  getTaskComments,
} = require('../controllers/commentController');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const {
  activityPaginationValidator,
  createCommentValidator,
  idParamValidator,
} = require('../validators/commentValidator');
const {
  taskIdParamValidator,
  listTasksValidator,
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
} = require('../validators/taskValidator');
const validateRequest = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(listTasksValidator, validateRequest, getTasks)
  .post(createTaskValidator, validateRequest, createTask);

router
  .route('/:id')
  .get(taskIdParamValidator, validateRequest, getTaskById)
  .put(updateTaskValidator, validateRequest, updateTask)
  .delete(taskIdParamValidator, validateRequest, deleteTask);

router.patch(
  '/:id/status',
  updateTaskStatusValidator,
  validateRequest,
  updateTaskStatus
);

router
  .route('/:id/comments')
  .get(idParamValidator, validateRequest, getTaskComments)
  .post(createCommentValidator, validateRequest, addTaskComment);

router.get(
  '/:id/activities',
  activityPaginationValidator,
  validateRequest,
  getTaskActivities
);

module.exports = router;

