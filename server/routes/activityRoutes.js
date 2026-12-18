const express = require('express');
const { getWorkspaceActivities } = require('../controllers/activityController');
const { workspaceActivityValidator } = require('../validators/commentValidator');
const validateRequest = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', workspaceActivityValidator, validateRequest, getWorkspaceActivities);

module.exports = router;

