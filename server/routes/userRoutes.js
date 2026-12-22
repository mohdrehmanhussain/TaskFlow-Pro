const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUserById,
  updateProfile,
  uploadUserAvatar,
  updateSettings,
  updateUserRole,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');

router.use(protect);

router.get('/', getUsers);
router.put('/profile', updateProfile);
router.post('/avatar', uploadAvatar.single('avatar'), uploadUserAvatar);
router.put('/settings', updateSettings);
router.get('/:id', getUserById);
router.put('/:id/role', authorize('admin'), updateUserRole);

module.exports = router;
