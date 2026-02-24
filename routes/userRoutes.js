const express = require('express');
const router = express.Router();
const { createUser, getUsers } = require('../controllers');
const { authenticate, authorize } = require('../middleware');

router.post('/', authenticate, authorize('MANAGER'), createUser);

router.get('/', authenticate, authorize('MANAGER'), getUsers);

module.exports = router;
