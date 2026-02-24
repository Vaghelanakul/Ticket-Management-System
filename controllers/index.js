const authController = require('./authController');
const userController = require('./userController');
const ticketController = require('./ticketController');
const commentController = require('./commentController');

module.exports = {
    ...authController,
    ...userController,
    ...ticketController,
    ...commentController
};
