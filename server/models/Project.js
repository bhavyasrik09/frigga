const mongoose = require('mongoose');
const { createSchemaOptions } = require('./schemaOptions');

const PROJECT_STATUSES = ['active', 'completed', 'archived'];
const PROJECT_KEY_REGEX = /^[A-Z][A-Z0-9]{1,9}$/;

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    key: {
      type: String,
      required: [true, 'Project key is required'],
      unique: true,
      uppercase: true,
      trim: true,
      match: [
        PROJECT_KEY_REGEX,
        'Project key must be 2-10 uppercase alphanumeric characters starting with a letter',
      ],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required'],
    },
    members: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: 'Status must be active, completed, or archived',
      },
      default: 'active',
    },
    startDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
      validate: {
        validator(value) {
          if (!value || !this.startDate) return true;
          return value >= this.startDate;
        },
        message: 'Due date cannot be earlier than start date',
      },
    },
    taskCounter: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
  },
  createSchemaOptions()
);

// Deduplicate member IDs and ensure the owner is always part of project members.
projectSchema.pre('validate', function syncMembers() {
  const uniqueIds = new Map();
  if (this.owner) {
    uniqueIds.set(String(this.owner), this.owner);
  }
  if (Array.isArray(this.members)) {
    for (const memberId of this.members) {
      if (memberId) {
        uniqueIds.set(String(memberId), memberId);
      }
    }
  }
  this.members = Array.from(uniqueIds.values());
});

projectSchema.index({ owner: 1, status: 1 });
projectSchema.index({ members: 1 });
projectSchema.index({ status: 1, createdAt: -1 });

const Project = mongoose.model('Project', projectSchema);

module.exports = Project;
module.exports.PROJECT_STATUSES = PROJECT_STATUSES;

