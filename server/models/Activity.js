const mongoose = require('mongoose');
const { createSchemaOptions } = require('./schemaOptions');

const ACTIVITY_ACTIONS = [
  'project_created',
  'project_updated',
  'member_added',
  'member_removed',
  'task_created',
  'task_updated',
  'status_changed',
  'priority_changed',
  'task_assigned',
  'task_deleted',
  'comment_added',
  'comment_deleted',
];

const activitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    action: {
      type: String,
      required: [true, 'Activity action is required'],
      enum: {
        values: ACTIVITY_ACTIONS,
        message: 'Invalid activity action type',
      },
    },
    description: {
      type: String,
      required: [true, 'Activity description is required'],
      trim: true,
      maxlength: [500, 'Activity description cannot exceed 500 characters'],
    },
  },
  createSchemaOptions()
);

activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ task: 1, createdAt: -1 });
activitySchema.index({ user: 1, createdAt: -1 });

const Activity = mongoose.model('Activity', activitySchema);

module.exports = Activity;
module.exports.ACTIVITY_ACTIONS = ACTIVITY_ACTIONS;

