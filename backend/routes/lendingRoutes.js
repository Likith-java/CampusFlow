const express = require('express');
const router = express.Router();
const { createLending, getMyLendings, returnEquipment, cancelLending } = require('../controllers/lendingController');
const { verifyToken } = require('../middleware/auth');

router.post('/', verifyToken, createLending);
router.get('/my', verifyToken, getMyLendings);
router.put('/:id/return', verifyToken, returnEquipment);
router.put('/:id/cancel', verifyToken, cancelLending);

module.exports = router;
