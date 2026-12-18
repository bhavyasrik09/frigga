const Activity = require('../models/Activity');
const Project = require('../models/Project');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { hasProjectAccess } = require('../utils/projectAccess');

const USER_SAFE_FIELDS = 'name email role avatar';

async function queryPaginatedActivities(filter, req) {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('user', USER_SAFE_FIELDS)
      .populate('project', 'name key')
      .populate('task', 'taskKey title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    activities,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

/**
 * GET /api/projects/:id/activities
 * Returns paginated activity history for an accessible project.
 */
const getProjectActivities = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).select('owner members');
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!hasProjectAccess(project, req.user)) {
    throw new AppError('You do not have access to this project activity log.', 403);
  }

  const result = await queryPaginatedActivities({ project: project._id }, req);

  res.status(200).json({
    success: true,
    message: 'Project activities retrieved successfully',
    data: result,
  });
});

/**
 * GET /api/tasks/:id/activities
 * Returns paginated activity history for an accessible task.
 */
const getTaskActivities = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).select('project');
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const project = await Project.findById(task.project).select('owner members');
  if (!project || !hasProjectAccess(project, req.user)) {
    throw new AppError('You do not have access to this task activity log.', 403);
  }

  const result = await queryPaginatedActivities({ task: task._id }, req);

  res.status(200).json({
    success: true,
    message: 'Task activities retrieved successfully',
    data: result,
  });
});

/**
 * GET /api/activities
 * Returns paginated activity history across all projects the user can access.
 */
const getWorkspaceActivities = asyncHandler(async (req, res) => {
  let filter = {};

  if (req.user.role !== 'admin') {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .select('_id')
      .lean();
    filter = { project: { $in: projects.map((p) => p._id) } };
  }

  const result = await queryPaginatedActivities(filter, req);

  res.status(200).json({
    success: true,
    message: 'Workspace activities retrieved successfully',
    data: result,
  });
});

module.exports = {
  getProjectActivities,
  getTaskActivities,
  getWorkspaceActivities,
};

