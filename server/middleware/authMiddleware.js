const mongoose = require('mongoose');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/jwt');

/**
 * Verifies the Bearer JWT on protected routes and attaches the authenticated user to req.user.
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a Bearer token.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Authentication token has expired. Please log in again.', 401);
    }
    if (err.name === 'JsonWebTokenError') {
      throw new AppError('Invalid authentication token.', 401);
    }
    throw err;
  }

  if (!decoded?.id || !mongoose.isValidObjectId(decoded.id)) {
    throw new AppError('Invalid authentication token payload.', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('The account associated with this token no longer exists.', 401);
  }

  req.user = user;
  next();
});

module.exports = {
  protect,
};
