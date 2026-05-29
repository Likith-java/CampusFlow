const express = require('express');
const router = express.Router();
const { generateBookingQR, generateLendingQR, checkin, checkout } = require('../controllers/checkinController');
const { verifyToken } = require('../middleware/auth');

router.get('/bookings/:id/qr', verifyToken, generateBookingQR);
router.get('/lending/:id/qr', verifyToken, generateLendingQR);
router.post('/checkin', checkin);
router.post('/checkout', checkout);

module.exports = router;
