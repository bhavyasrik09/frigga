const env = require('../config/env');

/**
 * Normalizes known Mongoose, JSON parsing, and JWT errors into consistent HTTP responses.
 */
function normalizeError(err) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON payload in request body.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format.`;
  } else if (err.name === 'ValidationError' && err.errors && !Array.isArray(err.errors)) {
    statusCode = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldLabel = fields.length ? fields.join(', ') : 'resource';
    message = `Duplicate value for ${fieldLabel}.`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token.';
  }

  return { statusCode, message, errors };
}

/**
 * Centralized Express error-handling middleware returning a uniform JSON error envelope.
 */
// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  const { statusCode, message, errors } = normalizeError(err);

  if (!env.isProduction && statusCode >= 500) {
    console.error('[Error]', err);
  }

  const safeMessage =
    env.isProduction && statusCode >= 500 && !err.isOperational
      ? 'Internal Server Error'
      : message;

  const payload = {
    success: false,
    message: safeMessage,
  };

  if (errors) {
    payload.errors = errors;
  }

  if (!env.isProduction && err.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorMiddleware;

