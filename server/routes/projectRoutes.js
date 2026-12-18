const express = require('express');
const { getProjectActivities } = require('../controllers/activityController');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
} = require('../controllers/projectController');
const { getProjectTasks } = require('../controllers/taskController');
const { activityPaginationValidator } = require('../validators/commentValidator');
const {
  projectIdParamValidator,
  listProjectsValidator,
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
  removeMemberValidator,
} = require('../validators/projectValidator');
const {
  projectTasksParamValidator,
  listTasksValidator,
} = require('../validators/taskValidator');
const validateRequest = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(listProjectsValidator, validateRequest, getProjects)
  .post(createProjectValidator, validateRequest, createProject);

router
  .route('/:id')
  .get(projectIdParamValidator, validateRequest, getProjectById)
  .put(updateProjectValidator, validateRequest, updateProject)
  .delete(projectIdParamValidator, validateRequest, deleteProject);

router.post('/:id/members', addMemberValidator, validateRequest, addProjectMember);
router.delete(
  '/:id/members/:userId',
  removeMemberValidator,
  validateRequest,
  removeProjectMember
);
router.get(
  '/:projectId/tasks',
  projectTasksParamValidator,
  listTasksValidator,
  validateRequest,
  getProjectTasks
);
router.get(
  '/:id/activities',
  activityPaginationValidator,
  validateRequest,
  getProjectActivities
);

module.exports = router;

