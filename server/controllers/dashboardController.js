const Activity = require('../models/Activity');
const Project = require('../models/Project');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');

const STATUS_ORDER = [
  { status: 'todo', label: 'To Do' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'in_review', label: 'In Review' },
  { status: 'done', label: 'Done' },
];

const PRIORITY_ORDER = [
  { priority: 'low', label: 'Low' },
  { priority: 'medium', label: 'Medium' },
  { priority: 'high', label: 'High' },
  { priority: 'critical', label: 'Critical' },
];

function buildDistribution(rawBuckets, orderedDefs, keyField) {
  const countMap = new Map(rawBuckets.map((item) => [item._id, item.count]));
  return orderedDefs.map((def) => ({
    [keyField]: def[keyField],
    label: def.label,
    count: countMap.get(def[keyField]) || 0,
  }));
}

/**
 * GET /api/dashboard/stats
 * Returns MongoDB-aggregated project, task, bug, distribution, and activity statistics
 * scoped strictly to projects the authenticated user is authorized to access.
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const projectMatch =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ owner: req.user._id }, { members: req.user._id }] };

  const [projectAgg] = await Project.aggregate([
    { $match: projectMatch },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalProjects: { $sum: 1 },
              activeProjects: {
                $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
              },
            },
          },
        ],
        projectIds: [{ $project: { _id: 1 } }],
      },
    },
  ]);

  const projectSummary = projectAgg?.summary?.[0] || {
    totalProjects: 0,
    activeProjects: 0,
  };
  const projectIds = (projectAgg?.projectIds || []).map((doc) => doc._id);

  if (projectIds.length === 0) {
    return res.status(200).json({
      success: true,
      message: 'Dashboard statistics retrieved successfully',
      data: {
        totalProjects: 0,
        activeProjects: 0,
        totalTasks: 0,
        completedTasks: 0,
        pendingTasks: 0,
        inProgressTasks: 0,
        totalBugs: 0,
        openBugs: 0,
        criticalPriorityTasks: 0,
        assignedToMeTasks: 0,
        taskDistributionByStatus: buildDistribution([], STATUS_ORDER, 'status'),
        taskDistributionByPriority: buildDistribution([], PRIORITY_ORDER, 'priority'),
        recentActivity: [],
      },
    });
  }

  const [taskAggResults, recentActivity] = await Promise.all([
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $facet: {
          metrics: [
            {
              $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                completedTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
                },
                inProgressTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] },
                },
                pendingTasks: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['todo', 'in_review']] }, 1, 0],
                  },
                },
                totalBugs: {
                  $sum: { $cond: [{ $eq: ['$type', 'bug'] }, 1, 0] },
                },
                openBugs: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$type', 'bug'] },
                          { $ne: ['$status', 'done'] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                criticalPriorityTasks: {
                  $sum: { $cond: [{ $eq: ['$priority', 'critical'] }, 1, 0] },
                },
                assignedToMeTasks: {
                  $sum: {
                    $cond: [{ $eq: ['$assignedTo', req.user._id] }, 1, 0],
                  },
                },
              },
            },
          ],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        },
      },
    ]),
    Activity.find({ project: { $in: projectIds } })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'name email role avatar')
      .populate('project', 'name key')
      .populate('task', 'taskKey title')
      .lean(),
  ]);

  const taskAgg = taskAggResults?.[0] || {};
  const metrics = taskAgg.metrics?.[0] || {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    totalBugs: 0,
    openBugs: 0,
    criticalPriorityTasks: 0,
    assignedToMeTasks: 0,
  };

  return res.status(200).json({
    success: true,
    message: 'Dashboard statistics retrieved successfully',
    data: {
      totalProjects: projectSummary.totalProjects,
      activeProjects: projectSummary.activeProjects,
      totalTasks: metrics.totalTasks,
      completedTasks: metrics.completedTasks,
      pendingTasks: metrics.pendingTasks,
      inProgressTasks: metrics.inProgressTasks,
      totalBugs: metrics.totalBugs,
      openBugs: metrics.openBugs,
      criticalPriorityTasks: metrics.criticalPriorityTasks,
      assignedToMeTasks: metrics.assignedToMeTasks,
      taskDistributionByStatus: buildDistribution(
        taskAgg.byStatus || [],
        STATUS_ORDER,
        'status'
      ),
      taskDistributionByPriority: buildDistribution(
        taskAgg.byPriority || [],
        PRIORITY_ORDER,
        'priority'
      ),
      recentActivity,
    },
  });
});

module.exports = {
  getDashboardStats,
};

