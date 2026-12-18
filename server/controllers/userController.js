const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/users
 * Returns safe user profiles (no passwords) for project member assignment and team directory.
 */
const getUsers = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const filter = {};

  if (search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .select('name email role avatar createdAt')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    message: 'Users retrieved successfully',
    data: {
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        avatar: u.avatar,
        createdAt: u.createdAt,
      })),
    },
  });
});

module.exports = {
  getUsers,
};

