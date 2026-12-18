const mongoose = require('mongoose');
const { createSchemaOptions } = require('./schemaOptions');

const TASK_TYPES = ['task', 'bug', 'feature'];
const TASK_PRIORITIES = ['low', 'medium', 'high', 'critical'];
const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const TASK_KEY_REGEX = /^[A-Z][A-Z0-9]{1,9}-\d+$/;

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [3, 'Task title must be at least 3 characters'],
      maxlength: [160, 'Task title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [5000, 'Task description cannot exceed 5000 characters'],
      default: '',
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      maxlength: [5000, 'Steps to reproduce cannot exceed 5000 characters'],
      default: '',
    },
    environment: {
      type: String,
      trim: true,
      maxlength: [200, 'Environment cannot exceed 200 characters'],
      default: '',
    },
    taskKey: {
      type: String,
      required: [true, 'Task key is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        TASK_KEY_REGEX,
        'Task key must follow PROJECTKEY-NUMBER format (e.g., DTRK-101)',
      ],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator reference is required'],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: {
        values: TASK_TYPES,
        message: 'Type must be task, bug, or feature',
      },
      default: 'task',
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: 'Priority must be low, medium, high, or critical',
      },
      default: 'medium',
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Status must be todo, in_progress, in_review, or done',
      },
      default: 'todo',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    labels: {
      type: [String],
      default: [],
      set(items) {
        if (!Array.isArray(items)) return [];
        const normalized = items
          .map((label) => String(label).trim().toLowerCase())
          .filter(Boolean);
        return [...new Set(normalized)];
      },
      validate: {
        validator(items) {
          return items.length <= 10 && items.every((label) => label.length <= 30);
        },
        message: 'Up to 10 labels allowed, each at most 30 characters',
      },
    },
  },
  createSchemaOptions()
);

taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ project: 1, priority: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ createdBy: 1 });
taskSchema.index({ title: 'text', description: 'text', taskKey: 'text' });

const Task = mongoose.model('Task', taskSchema);

module.exports = Task;
module.exports.TASK_TYPES = TASK_TYPES;
module.exports.TASK_PRIORITIES = TASK_PRIORITIES;
module.exports.TASK_STATUSES = TASK_STATUSES;

