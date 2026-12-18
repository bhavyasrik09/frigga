const AppError = require('../utils/AppError');

/**
 * Handles unmatched routes by forwarding a 404 AppError to the central error handler.
 */
function notFoundMiddleware(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

module.exports = notFoundMiddleware;

