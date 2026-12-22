const express = require('express');
const router = express.Router();
const {
  getTaskComments,
  createComment,
  updateComment,
  deleteComment,
} = require('../controllers/commentController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/task/:taskId').get(getTaskComments).post(createComment);
router.route('/:id').put(updateComment).delete(deleteComment);

module.exports = router;
