const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/jwt');

function formatSafeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * POST /api/auth/register
 * Validates input, checks duplicate email, hashes password via User model hook, and returns JWT.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, avatar } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    avatar: avatar || '',
  });

  const token = signToken({ id: user._id, role: user.role });

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: formatSafeUser(user),
      token,
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticates email/password and returns safe user details with a signed JWT.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken({ id: user._id, role: user.role });

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: {
      user: formatSafeUser(user),
      token,
    },
  });
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile without sensitive fields.
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Authenticated user retrieved',
    data: {
      user: formatSafeUser(req.user),
    },
  });
});

module.exports = {
  register,
  login,
  getMe,
};

