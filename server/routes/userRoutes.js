const express = require('express');
const { query } = require('express-validator');
const { getUsers } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);
router.get(
  '/',
  [query('search').optional().trim().isString().isLength({ max: 100 })],
  validateRequest,
  getUsers
);

module.exports = router;
