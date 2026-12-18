const { body, param, query } = require('express-validator');
const { PROJECT_STATUSES } = require('../models/Project');

const PROJECT_KEY_REGEX = /^[A-Z][A-Z0-9]{1,9}$/;

function validateDueDateAfterStart(value, { req }) {
  if (!value || !req.body.startDate) return true;
  const start = new Date(req.body.startDate);
  const due = new Date(value);
  if (Number.isNaN(start.getTime()) || Number.isNaN(due.getTime())) return true;
  if (due < start) {
    throw new Error('Due date cannot be earlier than start date');
  }
  return true;
}

const projectIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid project ID format'),
];

const listProjectsValidator = [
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
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),
];

const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be between 2 and 100 characters'),

  body('key')
    .trim()
    .notEmpty()
    .withMessage('Project key is required')
    .toUpperCase()
    .matches(PROJECT_KEY_REGEX)
    .withMessage('Project key must be 2-10 uppercase alphanumeric characters starting with a letter'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),

  body('startDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Start date must be a valid ISO date'),

  body('dueDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Due date must be a valid ISO date')
    .custom(validateDueDateAfterStart),

  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array of user IDs'),
  body('members.*')
    .optional()
    .isMongoId()
    .withMessage('Each member must be a valid user ID'),
];

const updateProjectValidator = [
  ...projectIdParamValidator,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Project name must be between 2 and 100 characters'),

  body('key')
    .optional()
    .trim()
    .toUpperCase()
    .matches(PROJECT_KEY_REGEX)
    .withMessage('Project key must be 2-10 uppercase alphanumeric characters starting with a letter'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),

  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),

  body('startDate')
    .optional({ values: 'null' })
    .custom((value) => {
      if (value === null || value === '') return true;
      if (Number.isNaN(Date.parse(value))) {
        throw new Error('Start date must be a valid ISO date');
      }
      return true;
    }),

  body('dueDate')
    .optional({ values: 'null' })
    .custom((value) => {
      if (value === null || value === '') return true;
      if (Number.isNaN(Date.parse(value))) {
        throw new Error('Due date must be a valid ISO date');
      }
      return true;
    })
    .custom(validateDueDateAfterStart),

  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array of user IDs'),
  body('members.*')
    .optional()
    .isMongoId()
    .withMessage('Each member must be a valid user ID'),
];

const addMemberValidator = [
  ...projectIdParamValidator,
  body('userId')
    .optional()
    .isMongoId()
    .withMessage('userId must be a valid MongoDB ID'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .toLowerCase(),
  body().custom((_, { req }) => {
    if (!req.body.userId && !req.body.email) {
      throw new Error('Provide either userId or email to add a member');
    }
    return true;
  }),
];

const removeMemberValidator = [
  ...projectIdParamValidator,
  param('userId').isMongoId().withMessage('Invalid member userId format'),
];

module.exports = {
  projectIdParamValidator,
  listProjectsValidator,
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
  removeMemberValidator,
};

