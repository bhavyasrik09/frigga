const express = require('express');
const { getHealthStatus } = require('../controllers/healthController');
const activityRoutes = require('./activityRoutes');
const authRoutes = require('./authRoutes');
const commentRoutes = require('./commentRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const projectRoutes = require('./projectRoutes');
const taskRoutes = require('./taskRoutes');
const userRoutes = require('./userRoutes');

const router = express.Router();

router.get('/health', getHealthStatus);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/projects', projectRoutes);
router.use('/tasks', taskRoutes);
router.use('/comments', commentRoutes);
router.use('/activities', activityRoutes);
router.use('/users', userRoutes);

module.exports = router;
