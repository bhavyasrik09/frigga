const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('./AppError');

function requireJwtSecret() {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }
  return env.jwtSecret;
}

/**
 * Signs an HS256 JWT access token containing user identity claims.
 */
function signToken(payload) {
  return jwt.sign(payload, requireJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * Verifies an HS256 JWT access token and returns its decoded payload.
 */
function verifyToken(token) {
  return jwt.verify(token, requireJwtSecret(), {
    algorithms: ['HS256'],
  });
}

module.exports = {
  signToken,
  verifyToken,
};
