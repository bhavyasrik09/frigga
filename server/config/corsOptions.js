const env = require('./env');
const AppError = require('../utils/AppError');

/**
 * Configures CORS to allow requests from the configured frontend origin(s)
 * as well as non-browser tools (e.g., Postman, curl) that omit Origin.
 */
const corsOptions = {
  origin(origin, callback) {
    if (!origin || env.clientOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new AppError(`CORS policy blocked origin: ${origin}`, 403));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

module.exports = corsOptions;

