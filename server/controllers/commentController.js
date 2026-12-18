const Comment = require('../models/Comment');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { logActivity } = require('../services/activityService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { hasProjectAccess, isProjectManagerOrAdmin } = require('../utils/projectAccess');

const AUTHOR_SAFE_FIELDS = 'name email role avatar';

async function loadAuthorizedTaskAndProject(taskId, user) {
  const task = await Task.findById(taskId);
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const project = await Project.findById(task.project).select('owner members key');
  if (!project || !hasProjectAccess(project, user)) {
    throw new AppError('You do not have permission to access discussions on this task.', 403);
  }

  return { task, project };
}

/**
 * POST /api/tasks/:id/comments
 * Adds a comment to an accessible task and logs a comment_added activity record.
 */
const addTaskComment = asyncHandler(async (req, res) => {
  const { task, project } = await loadAuthorizedTaskAndProject(req.params.id, req.user);

  const comment = await Comment.create({
    task: task._id,
    author: req.user._id,
    content: req.body.content,
  });

  await comment.populate('author', AUTHOR_SAFE_FIELDS);

  await logActivity({
    project: project._id,
    task: task._id,
    user: req.user._id,
    action: 'comment_added',
    description: `Commented on ${task.taskKey}`,
  });

  res.status(201).json({
    success: true,
    message: 'Comment added successfully',
    data: { comment },
  });
});

/**
 * GET /api/tasks/:id/comments
 * Retrieves chronological comments for an accessible task with populated author info.
 */
const getTaskComments = asyncHandler(async (req, res) => {
  const { task } = await loadAuthorizedTaskAndProject(req.params.id, req.user);

  const comments = await Comment.find({ task: task._id })
    .populate('author', AUTHOR_SAFE_FIELDS)
    .sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    message: 'Comments retrieved successfully',
    data: { comments },
  });
});

/**
 * DELETE /api/comments/:id
 * Deletes a comment if the requester is the author, an admin, or an authorized project manager/owner.
 */
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    throw new AppError('Comment not found.', 404);
  }

  const task = await Task.findById(comment.task).select('project taskKey');
  const project = task ? await Project.findById(task.project).select('owner members') : null;

  const isAuthor = String(comment.author) === String(req.user._id);
  const canModerate = project ? isProjectManagerOrAdmin(project, req.user) : req.user.role === 'admin';

  if (!isAuthor && !canModerate) {
    throw new AppError('You do not have permission to delete this comment.', 403);
  }

  await Comment.deleteOne({ _id: comment._id });

  if (project && task) {
    await logActivity({
      project: project._id,
      task: task._id,
      user: req.user._id,
      action: 'comment_deleted',
      description: `Removed a comment on ${task.taskKey}`,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully',
    data: { id: comment._id },
  });
});

module.exports = {
  addTaskComment,
  getTaskComments,
  deleteComment,
};

