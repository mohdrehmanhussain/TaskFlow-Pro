const express = require('express');
const router = express.Router();
const { getTeamDirectory, inviteTeamMember } = require('../controllers/teamController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getTeamDirectory);
router.post('/invite', inviteTeamMember);

module.exports = router;
