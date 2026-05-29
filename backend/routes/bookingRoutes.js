const express = require('express');
const router = express.Router();
const { createBooking, createRecurringBooking, getMyBookings, cancelBooking } = require('../controllers/bookingController');
const { verifyToken } = require('../middleware/auth');

router.post('/', verifyToken, createBooking);
router.post('/recurring', verifyToken, createRecurringBooking);
router.get('/my', verifyToken, getMyBookings);
router.put('/:id/cancel', verifyToken, cancelBooking);

module.exports = router;
