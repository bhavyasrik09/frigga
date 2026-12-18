function idStr(entity) {
  return String(entity?._id || entity);
}

/**
 * Checks whether a user can view or collaborate inside a project.
 */
function hasProjectAccess(project, user) {
  if (!project || !user) return false;
  if (user.role === 'admin') return true;
  const userId = String(user._id);
  if (idStr(project.owner) === userId) return true;
  return (project.members || []).some((member) => idStr(member) === userId);
}

/**
 * Checks whether a user is an admin, project owner, or authorized project manager.
 */
function isProjectManagerOrAdmin(project, user) {
  if (!project || !user) return false;
  if (user.role === 'admin') return true;
  if (idStr(project.owner) === String(user._id)) return true;
  return user.role === 'manager' && hasProjectAccess(project, user);
}

module.exports = {
  idStr,
  hasProjectAccess,
  isProjectManagerOrAdmin,
};

