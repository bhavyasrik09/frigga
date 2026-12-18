const Activity = require('../models/Activity');
const Comment = require('../models/Comment');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { logActivity } = require('../services/activityService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const USER_SAFE_FIELDS = 'name email role avatar';

function getEntityId(entity) {
  return String(entity?._id || entity);
}

function hasProjectAccess(project, user) {
  if (user.role === 'admin') return true;
  const userId = String(user._id);
  if (getEntityId(project.owner) === userId) return true;
  return project.members.some((member) => getEntityId(member) === userId);
}

function canManageProject(project, user) {
  if (user.role === 'admin') return true;
  return getEntityId(project.owner) === String(user._id);
}

async function populateProjectDoc(project) {
  return project.populate([
    { path: 'owner', select: USER_SAFE_FIELDS },
    { path: 'members', select: USER_SAFE_FIELDS },
  ]);
}

async function getTaskStatsMap(projectIds) {
  if (!projectIds.length) return new Map();

  const stats = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
        },
      },
    },
  ]);

  const map = new Map();
  for (const row of stats) {
    map.set(String(row._id), {
      total: row.total,
      completed: row.completed,
      open: row.total - row.completed,
    });
  }
  return map;
}

function formatProjectResponse(projectDoc, statsMap) {
  const obj = projectDoc.toJSON ? projectDoc.toJSON() : projectDoc;
  const stats = statsMap.get(String(obj._id)) || { total: 0, open: 0, completed: 0 };
  return {
    ...obj,
    taskStats: stats,
  };
}

async function validateMemberIds(memberIds) {
  if (!Array.isArray(memberIds) || memberIds.length === 0) return [];
  const uniqueIds = [...new Set(memberIds.map(String))];
  const existingCount = await User.countDocuments({ _id: { $in: uniqueIds } });
  if (existingCount !== uniqueIds.length) {
    throw new AppError('One or more selected member users do not exist.', 400);
  }
  return uniqueIds;
}

/**
 * POST /api/projects
 * Creates a new project with the authenticated user as owner.
 */
const createProject = asyncHandler(async (req, res) => {
  const { name, description, key, status, startDate, dueDate, members } = req.body;
  const normalizedKey = key.toUpperCase();

  const existing = await Project.findOne({ key: normalizedKey });
  if (existing) {
    throw new AppError(`Project key "${normalizedKey}" is already in use.`, 409);
  }

  const validMemberIds = await validateMemberIds(members);

  const project = await Project.create({
    name,
    description: description || '',
    key: normalizedKey,
    owner: req.user._id,
    members: validMemberIds,
    status: status || 'active',
    startDate: startDate || null,
    dueDate: dueDate || null,
  });

  await populateProjectDoc(project);

  await logActivity({
    project: project._id,
    user: req.user._id,
    action: 'project_created',
    description: `Created project ${project.key} (${project.name})`,
  });

  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    data: {
      project: formatProjectResponse(project, new Map()),
    },
  });
});

/**
 * GET /api/projects
 * Lists projects accessible to the user with search, status filtering, and pagination.
 */
const getProjects = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 9;
  const skip = (page - 1) * limit;
  const { search = '', status = '' } = req.query;

  const conditions = [];

  if (req.user.role !== 'admin') {
    conditions.push({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    });
  }

  if (status) {
    conditions.push({ status });
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    conditions.push({
      $or: [{ name: regex }, { key: regex }],
    });
  }

  const filter = conditions.length > 0 ? { $and: conditions } : {};

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('owner', USER_SAFE_FIELDS)
      .populate('members', USER_SAFE_FIELDS)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  const statsMap = await getTaskStatsMap(projects.map((p) => p._id));
  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    success: true,
    message: 'Projects retrieved successfully',
    data: {
      projects: projects.map((p) => formatProjectResponse(p, statsMap)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    },
  });
});

/**
 * GET /api/projects/:id
 * Returns a single project with populated owner, members, and task counts.
 */
const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('owner', USER_SAFE_FIELDS)
    .populate('members', USER_SAFE_FIELDS);

  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!hasProjectAccess(project, req.user)) {
    throw new AppError('You do not have access to this project.', 403);
  }

  const statsMap = await getTaskStatsMap([project._id]);

  res.status(200).json({
    success: true,
    message: 'Project retrieved successfully',
    data: {
      project: formatProjectResponse(project, statsMap),
    },
  });
});

/**
 * PUT /api/projects/:id
 * Updates project details (owner or admin only).
 */
const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!canManageProject(project, req.user)) {
    throw new AppError('Only the project owner or an admin can update this project.', 403);
  }

  const { name, description, key, status, startDate, dueDate, members } = req.body;

  if (key !== undefined) {
    const normalizedKey = key.toUpperCase();
    if (normalizedKey !== project.key) {
      const duplicate = await Project.findOne({
        key: normalizedKey,
        _id: { $ne: project._id },
      });
      if (duplicate) {
        throw new AppError(`Project key "${normalizedKey}" is already in use.`, 409);
      }
      project.key = normalizedKey;
    }
  }

  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (status !== undefined) project.status = status;
  if (startDate !== undefined) project.startDate = startDate || null;
  if (dueDate !== undefined) project.dueDate = dueDate || null;
  if (members !== undefined) {
    project.members = await validateMemberIds(members);
  }

  await project.save();
  await populateProjectDoc(project);

  await logActivity({
    project: project._id,
    user: req.user._id,
    action: 'project_updated',
    description: `Updated project ${project.key}`,
  });

  const statsMap = await getTaskStatsMap([project._id]);

  res.status(200).json({
    success: true,
    message: 'Project updated successfully',
    data: {
      project: formatProjectResponse(project, statsMap),
    },
  });
});

/**
 * DELETE /api/projects/:id
 * Deletes a project and cascades cleanup for its tasks, comments, and activities.
 */
const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!canManageProject(project, req.user)) {
    throw new AppError('Only the project owner or an admin can delete this project.', 403);
  }

  const tasks = await Task.find({ project: project._id }).select('_id').lean();
  const taskIds = tasks.map((t) => t._id);

  await Promise.all([
    taskIds.length ? Comment.deleteMany({ task: { $in: taskIds } }) : Promise.resolve(),
    Task.deleteMany({ project: project._id }),
    Activity.deleteMany({ project: project._id }),
    Project.deleteOne({ _id: project._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Project deleted successfully',
    data: { id: project._id },
  });
});

/**
 * POST /api/projects/:id/members
 * Adds a member to the project by userId or email (owner or admin only).
 */
const addProjectMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!canManageProject(project, req.user)) {
    throw new AppError('Only the project owner or an admin can manage project members.', 403);
  }

  const { userId, email } = req.body;
  const targetUser = userId
    ? await User.findById(userId)
    : await User.findOne({ email: email.toLowerCase() });

  if (!targetUser) {
    throw new AppError('User not found.', 404);
  }

  const alreadyMember = project.members.some(
    (memberId) => String(memberId) === String(targetUser._id)
  );
  if (alreadyMember) {
    throw new AppError('User is already a member of this project.', 409);
  }

  project.members.push(targetUser._id);
  await project.save();
  await populateProjectDoc(project);

  await logActivity({
    project: project._id,
    user: req.user._id,
    action: 'member_added',
    description: `Added ${targetUser.name} to ${project.key}`,
  });

  const statsMap = await getTaskStatsMap([project._id]);

  res.status(200).json({
    success: true,
    message: 'Member added to project',
    data: {
      project: formatProjectResponse(project, statsMap),
    },
  });
});

/**
 * DELETE /api/projects/:id/members/:userId
 * Removes a member from the project (cannot remove the project owner).
 */
const removeProjectMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!canManageProject(project, req.user)) {
    throw new AppError('Only the project owner or an admin can manage project members.', 403);
  }

  const { userId } = req.params;
  if (String(project.owner) === String(userId)) {
    throw new AppError('Project owner cannot be removed from project members.', 400);
  }

  const isMember = project.members.some((memberId) => String(memberId) === String(userId));
  if (!isMember) {
    throw new AppError('User is not a member of this project.', 404);
  }

  const removedUser = await User.findById(userId).select('name').lean();
  project.members = project.members.filter((memberId) => String(memberId) !== String(userId));

  await project.save();
  await populateProjectDoc(project);

  await logActivity({
    project: project._id,
    user: req.user._id,
    action: 'member_removed',
    description: `Removed ${removedUser?.name || 'member'} from ${project.key}`,
  });

  const statsMap = await getTaskStatsMap([project._id]);

  res.status(200).json({
    success: true,
    message: 'Member removed from project',
    data: {
      project: formatProjectResponse(project, statsMap),
    },
  });
});

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
};

