const Activity = require('../models/Activity');

/**
 * Records an audit activity event. Failures are logged without breaking the main mutation.
 */
async function logActivity({ project, task = null, user, action, description }) {
  try {
    await Activity.create({
      project,
      task,
      user,
      action,
      description,
    });
  } catch (error) {
    console.error(`[Activity] Failed to log "${action}": ${error.message}`);
  }
}

module.exports = {
  logActivity,
};

