const env = require('../config/env');
const { getDatabaseState } = require('../config/database');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/health
 * Reports API process health, uptime, and current MongoDB connection state.
 */
const getHealthStatus = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'DevTrack API is healthy',
    data: {
      status: 'ok',
      environment: env.nodeEnv,
      database: getDatabaseState(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = {
  getHealthStatus,
};

