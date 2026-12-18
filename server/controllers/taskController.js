const Comment = require('../models/Comment');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { logActivity } = require('../services/activityService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const USER_SAFE_FIELDS = 'name email role avatar';
const PROJECT_SAFE_FIELDS = 'name key status owner members';

function idStr(entity) {
  return String(entity?._id || entity);
}

function hasProjectAccess(project, user) {
  if (user.role === 'admin') return true;
  const userId = String(user._id);
  if (idStr(project.owner) === userId) return true;
  return (project.members || []).some((m) => idStr(m) === userId);
}

function canModifyTask(task, project, user) {
  if (user.role === 'admin') return true;
  const userId = String(user._id);
  if (idStr(project.owner) === userId) return true;
  if (user.role === 'manager' && hasProjectAccess(project, user)) return true;
  return idStr(task.createdBy) === userId;
}

function canUpdateTaskStatus(task, project, user) {
  if (canModifyTask(task, project, user)) return true;
  return task.assignedTo && idStr(task.assignedTo) === String(user._id);
}

async function populateTaskDoc(task) {
  return task.populate([
    {
      path: 'project',
      select: PROJECT_SAFE_FIELDS,
      populate: { path: 'members', select: USER_SAFE_FIELDS },
    },
    { path: 'createdBy', select: USER_SAFE_FIELDS },
    { path: 'assignedTo', select: USER_SAFE_FIELDS },
  ]);
}

async function validateAssigneeInProject(project, assignedTo) {
  if (!assignedTo) return null;

  const targetUser = await User.findById(assignedTo).select('_id name');
  if (!targetUser) {
    throw new AppError('Assigned user not found.', 404);
  }

  const targetId = String(targetUser._id);
  const isMember =
    idStr(project.owner) === targetId ||
    (project.members || []).some((memberId) => idStr(memberId) === targetId);

  if (!isMember) {
    throw new AppError('Assigned user must be a member of the selected project.', 400);
  }

  return targetUser;
}

async function generateNextTaskKey(projectId) {
  const updatedProject = await Project.findByIdAndUpdate(
    projectId,
    { $inc: { taskCounter: 1 } },
    { returnDocument: 'after' }
  ).select('key taskCounter');

  if (!updatedProject) {
    throw new AppError('Project not found.', 404);
  }

  return `${updatedProject.key}-${100 + updatedProject.taskCounter}`;
}

async function executeTaskQuery({ req, forcedProjectId = null }) {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const {
    search = '',
    status = '',
    priority = '',
    type = '',
    project: queryProject = '',
    assignedTo = '',
    assignee = '',
  } = req.query;

  const projectIdFilter = forcedProjectId || queryProject;
  const assigneeFilter = assignedTo || assignee;
  const conditions = [];

  if (projectIdFilter) {
    const project = await Project.findById(projectIdFilter).select('owner members');
    if (!project) {
      throw new AppError('Project not found.', 404);
    }
    if (!hasProjectAccess(project, req.user)) {
      throw new AppError('You do not have access to this project.', 403);
    }
    conditions.push({ project: project._id });
  } else if (req.user.role !== 'admin') {
    const accessibleProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .select('_id')
      .lean();

    const projectIds = accessibleProjects.map((p) => p._id);
    conditions.push({ project: { $in: projectIds } });
  }

  if (status) conditions.push({ status });
  if (priority) conditions.push({ priority });
  if (type) conditions.push({ type });
  if (assigneeFilter) conditions.push({ assignedTo: assigneeFilter });

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    conditions.push({
      $or: [{ title: regex }, { taskKey: regex }],
    });
  }

  const filter = conditions.length > 0 ? { $and: conditions } : {};

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate({
        path: 'project',
        select: 'name key status',
      })
      .populate('createdBy', USER_SAFE_FIELDS)
      .populate('assignedTo', USER_SAFE_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    tasks,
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
 * POST /api/tasks
 * Creates a task or bug report inside an accessible project and generates a unique taskKey.
 */
const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    stepsToReproduce,
    environment,
    project: projectId,
    assignedTo,
    type,
    priority,
    status,
    dueDate,
    labels,
  } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Project not found.', 404);
  }

  if (!hasProjectAccess(project, req.user)) {
    throw new AppError('You must be a member of the project to create tasks.', 403);
  }

  const assigneeUser = await validateAssigneeInProject(project, assignedTo);
  const taskKey = await generateNextTaskKey(project._id);

  const task = await Task.create({
    title,
    description: description || '',
    stepsToReproduce: stepsToReproduce || '',
    environment: environment || '',
    taskKey,
    project: project._id,
    createdBy: req.user._id,
    assignedTo: assigneeUser ? assigneeUser._id : null,
    type: type || 'task',
    priority: priority || 'medium',
    status: status || 'todo',
    dueDate: dueDate || null,
    labels: Array.isArray(labels) ? labels : [],
  });

  await populateTaskDoc(task);

  await logActivity({
    project: project._id,
    task: task._id,
    user: req.user._id,
    action: 'task_created',
    description: `Created ${task.type} ${task.taskKey}: ${task.title}`,
  });

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: { task },
  });
});

/**
 * GET /api/tasks
 * Lists accessible tasks with search, filtering, and pagination.
 */
const getTasks = asyncHandler(async (req, res) => {
  const result = await executeTaskQuery({ req });

  res.status(200).json({
    success: true,
    message: 'Tasks retrieved successfully',
    data: result,
  });
});

/**
 * GET /api/projects/:projectId/tasks
 * Lists tasks for a specific project with search, filtering, and pagination.
 */
const getProjectTasks = asyncHandler(async (req, res) => {
  const result = await executeTaskQuery({
    req,
    forcedProjectId: req.params.projectId,
  });

  res.status(200).json({
    success: true,
    message: 'Project tasks retrieved successfully',
    data: result,
  });
});

/**
 * GET /api/tasks/:id
 * Returns full details for a single task or bug report.
 */
const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const project = await Project.findById(task.project).select('owner members');
  if (!project || !hasProjectAccess(project, req.user)) {
    throw new AppError('You do not have access to this task.', 403);
  }

  await populateTaskDoc(task);

  res.status(200).json({
    success: true,
    message: 'Task retrieved successfully',
    data: { task },
  });
});

/**
 * PUT /api/tasks/:id
 * Updates a task (permitted for task creator, project owner, project manager, or admin).
 */
const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const project = await Project.findById(task.project);
  if (!project) {
    throw new AppError('Parent project not found.', 404);
  }

  if (!canModifyTask(task, project, req.user)) {
    throw new AppError('You do not have permission to modify this task.', 403);
  }

  const {
    title,
    description,
    stepsToReproduce,
    environment,
    assignedTo,
    type,
    priority,
    status,
    dueDate,
    labels,
  } = req.body;

  const previousStatus = task.status;
  const previousPriority = task.priority;
  const previousAssignee = task.assignedTo ? String(task.assignedTo) : null;

  if (assignedTo !== undefined) {
    const assigneeUser = await validateAssigneeInProject(project, assignedTo);
    task.assignedTo = assigneeUser ? assigneeUser._id : null;
  }

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (stepsToReproduce !== undefined) task.stepsToReproduce = stepsToReproduce;
  if (environment !== undefined) task.environment = environment;
  if (type !== undefined) task.type = type;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate || null;
  if (labels !== undefined) task.labels = labels;

  await task.save();
  await populateTaskDoc(task);

  const newAssignee = task.assignedTo ? String(task.assignedTo._id) : null;
  const events = [];

  if (status !== undefined && status !== previousStatus) {
    events.push({
      action: 'status_changed',
      description: `Changed ${task.taskKey} status from ${previousStatus} to ${task.status}`,
    });
  }
  if (priority !== undefined && priority !== previousPriority) {
    events.push({
      action: 'priority_changed',
      description: `Changed ${task.taskKey} priority from ${previousPriority} to ${task.priority}`,
    });
  }
  if (assignedTo !== undefined && newAssignee !== previousAssignee) {
    events.push({
      action: 'task_assigned',
      description: task.assignedTo
        ? `Assigned ${task.taskKey} to ${task.assignedTo.name}`
        : `Unassigned ${task.taskKey}`,
    });
  }
  if (events.length === 0) {
    events.push({
      action: 'task_updated',
      description: `Updated ${task.taskKey}`,
    });
  }

  await Promise.all(
    events.map((evt) =>
      logActivity({
        project: project._id,
        task: task._id,
        user: req.user._id,
        action: evt.action,
        description: evt.description,
      })
    )
  );

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: { task },
  });
});

/**
 * PATCH /api/tasks/:id/status
 * Transitions task status cleanly (allowed for creator, assignee, project owner/manager, or admin).
 */
const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const project = await Project.findById(task.project);
  if (!project) {
    throw new AppError('Parent project not found.', 404);
  }

  if (!canUpdateTaskStatus(task, project, req.user)) {
    throw new AppError('You do not have permission to update this task status.', 403);
  }

  const previousStatus = task.status;
  task.status = req.body.status;
  await task.save();
  await populateTaskDoc(task);

  if (previousStatus !== task.status) {
    await logActivity({
      project: project._id,
      task: task._id,
      user: req.user._id,
      action: 'status_changed',
      description: `Moved ${task.taskKey} from ${previousStatus} to ${task.status}`,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Task status updated successfully',
    data: { task },
  });
});

/**
 * DELETE /api/tasks/:id
 * Deletes a task and its comments (permitted for task creator, project owner, manager, or admin).
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const project = await Project.findById(task.project);
  if (!project) {
    throw new AppError('Parent project not found.', 404);
  }

  if (!canModifyTask(task, project, req.user)) {
    throw new AppError('You do not have permission to delete this task.', 403);
  }

  await Promise.all([
    Comment.deleteMany({ task: task._id }),
    Task.deleteOne({ _id: task._id }),
  ]);

  await logActivity({
    project: project._id,
    task: null,
    user: req.user._id,
    action: 'task_deleted',
    description: `Deleted ${task.taskKey} (${task.title})`,
  });

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
    data: { id: task._id },
  });
});

module.exports = {
  createTask,
  getTasks,
  getProjectTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
