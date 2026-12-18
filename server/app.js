const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const env = require('./config/env');
const corsOptions = require('./config/corsOptions');
const apiRoutes = require('./routes');
const { apiRateLimiter } = require('./middleware/rateLimitMiddleware');
const sanitizeMiddleware = require('./middleware/sanitizeMiddleware');
const notFoundMiddleware = require('./middleware/notFoundMiddleware');
const errorMiddleware = require('./middleware/errorMiddleware');

const app = express();

// Trust first reverse proxy (Render/Vercel) for accurate rate-limit IP detection
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security & HTTP logging middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan(env.isProduction ? 'combined' : 'dev'));

// Body parsers with bounded payload sizes
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Strip '$' and '.' keys to prevent MongoDB operator injection
app.use(sanitizeMiddleware);

// Base server ping
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'DevTrack API server is running',
    health: '/api/health',
  });
});

// REST API routes with global rate limiting
app.use('/api', apiRateLimiter, apiRoutes);

// 404 & centralized error handling
app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
