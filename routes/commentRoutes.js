const express = require('express');
const router = express.Router();
const { updateComment, deleteComment } = require('../controllers');
const { authenticate } = require('../middleware');

router.patch('/:id', authenticate, updateComment);

router.delete('/:id', authenticate, deleteComment);

module.exports = router;
