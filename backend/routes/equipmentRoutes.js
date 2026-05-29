const express = require('express');
const router = express.Router();
const { getEquipment } = require('../controllers/equipmentController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getEquipment);

module.exports = router;
