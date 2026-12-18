const { rateLimit } = require('express-rate-limit');

const skipInNormalTests = () =>
  process.env.NODE_ENV === 'test' && process.env.ENABLE_TEST_RATE_LIMIT !== 'true';

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInNormalTests,
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
  },
});

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInNormalTests,
  message: {
    success: false,
    message: 'Too many API requests from this IP. Please slow down and try again shortly.',
  },
});

module.exports = {
  authRateLimiter,
  apiRateLimiter,
};
