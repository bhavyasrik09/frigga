const { body, param, query } = require('express-validator');
const { TASK_PRIORITIES, TASK_STATUSES, TASK_TYPES } = require('../models/Task');

const taskIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid task ID format'),
];

const projectTasksParamValidator = [
  param('projectId').isMongoId().withMessage('Invalid project ID format'),
];

const listTasksValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50')
    .toInt(),
  query('search').optional().trim().isString().isLength({ max: 100 }),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),
  query('type')
    .optional({ values: 'falsy' })
    .isIn(TASK_TYPES)
    .withMessage(`Type must be one of: ${TASK_TYPES.join(', ')}`),
  query('project')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid project filter ID'),
  query('assignedTo')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid assignee filter ID'),
  query('assignee')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid assignee filter ID'),
];

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required')
    .isLength({ min: 3, max: 160 })
    .withMessage('Task title must be between 3 and 160 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),

  body('stepsToReproduce')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Steps to reproduce cannot exceed 5000 characters'),

  body('environment')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Environment cannot exceed 200 characters'),

  body('project')
    .notEmpty()
    .withMessage('Project is required')
    .isMongoId()
    .withMessage('Invalid project ID format'),

  body('assignedTo')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid assignedTo user ID format'),

  body('type')
    .optional()
    .isIn(TASK_TYPES)
    .withMessage(`Type must be one of: ${TASK_TYPES.join(', ')}`),

  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),

  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),

  body('dueDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Due date must be a valid ISO date'),

  body('labels')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Labels must be an array of at most 10 items'),
  body('labels.*')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 30 })
    .withMessage('Each label must be at most 30 characters'),
];

const updateTaskValidator = [
  ...taskIdParamValidator,
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 160 })
    .withMessage('Task title must be between 3 and 160 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),

  body('stepsToReproduce')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Steps to reproduce cannot exceed 5000 characters'),

  body('environment')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Environment cannot exceed 200 characters'),

  body('assignedTo')
    .optional({ values: 'null' })
    .custom((value) => {
      if (value === null || value === '') return true;
      if (!/^[a-fA-F0-9]{24}$/.test(String(value))) {
        throw new Error('Invalid assignedTo user ID format');
      }
      return true;
    }),

  body('type')
    .optional()
    .isIn(TASK_TYPES)
    .withMessage(`Type must be one of: ${TASK_TYPES.join(', ')}`),

  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),

  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),

  body('dueDate')
    .optional({ values: 'null' })
    .custom((value) => {
      if (value === null || value === '') return true;
      if (Number.isNaN(Date.parse(value))) {
        throw new Error('Due date must be a valid ISO date');
      }
      return true;
    }),

  body('labels')
    .optional()
    .isArray({ max: 10 })
    .withMessage('Labels must be an array of at most 10 items'),
];

const updateTaskStatusValidator = [
  ...taskIdParamValidator,
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
];

module.exports = {
  taskIdParamValidator,
  projectTasksParamValidator,
  listTasksValidator,
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
};

