const express = require('express');
const router = express.Router();
const { getMyWaitlist, leaveWaitlist } = require('../controllers/waitlistController');
const { verifyToken } = require('../middleware/auth');

router.get('/my', verifyToken, getMyWaitlist);
router.delete('/:id', verifyToken, leaveWaitlist);

module.exports = router;
