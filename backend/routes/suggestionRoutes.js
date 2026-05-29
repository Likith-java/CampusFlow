const express = require('express');
const router = express.Router();
const { getSuggestions } = require('../controllers/suggestionController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, getSuggestions);

module.exports = router;
