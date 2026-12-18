const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Collects express-validator failures and forwards a 400 AppError
 * to the centralized error handler.
 */
function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return next(new AppError('Validation failed.', 400, formattedErrors));
}

module.exports = validateRequest;

