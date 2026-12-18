const express = require('express');
const { deleteComment } = require('../controllers/commentController');
const { idParamValidator } = require('../validators/commentValidator');
const validateRequest = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.delete('/:id', idParamValidator, validateRequest, deleteComment);

module.exports = router;

