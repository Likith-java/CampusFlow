const express = require('express');
const router = express.Router();
const { getResources, getAvailableResources } = require('../controllers/resourceController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getResources);
router.get('/available', verifyToken, getAvailableResources);

module.exports = router;
