const express = require('express');
const router = express.Router();
const { submitRating, getRating, getUserRatings, deleteRating } = require('../controllers/ratingController');
const { verifyToken } = require('../middleware/auth');

router.post('/', verifyToken, submitRating);
router.get('/user', verifyToken, getUserRatings);
router.get('/:type/:id', verifyToken, getRating);
router.delete('/:id', verifyToken, deleteRating);

module.exports = router;
