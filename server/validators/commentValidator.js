const { body, param, query } = require('express-validator');

const idParamValidator = [
  param('id').isMongoId().withMessage('Invalid ID format'),
];

const createCommentValidator = [
  ...idParamValidator,
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required')
    .isLength({ min: 1, max: 2000 })
    .withMessage('Comment content cannot exceed 2000 characters'),
];

const activityPaginationValidator = [
  ...idParamValidator,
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
];

const workspaceActivityValidator = [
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
];

module.exports = {
  idParamValidator,
  createCommentValidator,
  activityPaginationValidator,
  workspaceActivityValidator,
};

