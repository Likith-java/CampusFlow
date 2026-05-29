const express = require('express');
const router = express.Router();
const { getPreferences, updatePreferences, getNotificationLogs } = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/auth');

router.get('/preferences', verifyToken, getPreferences);
router.put('/preferences', verifyToken, updatePreferences);
router.get('/logs', verifyToken, getNotificationLogs);

module.exports = router;
