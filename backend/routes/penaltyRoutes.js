const express = require('express');
const router = express.Router();
const { getMyPenalties, hasActivePenalties, waivePenalty, getAllPenalties } = require('../controllers/penaltyController');
const { verifyToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

router.get('/my', verifyToken, getMyPenalties);
router.get('/check', verifyToken, hasActivePenalties);
router.get('/all', verifyToken, checkRole('admin'), getAllPenalties);
router.put('/:id/waive', verifyToken, checkRole('admin'), waivePenalty);

module.exports = router;