const express = require('express');
const router = express.Router();
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  moveTask,
  deleteTask,
  addAttachment,
  deleteAttachment,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { uploadAttachment } = require('../middleware/upload');

router.use(protect);

router.route('/').get(getTasks).post(createTask);
router.route('/:id').get(getTaskById).put(updateTask).delete(deleteTask);
router.patch('/:id/move', moveTask);
router.post('/:id/attachments', uploadAttachment.single('file'), addAttachment);
router.delete('/:id/attachments/:attachmentId', deleteAttachment);

module.exports = router;
