const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { authMiddleware } = require('../middleware/auth.middleware');
const usersController = require('../controllers/users.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/me', asyncHandler(usersController.getMe));
router.put('/me', asyncHandler(usersController.updateMe));

module.exports = router;

