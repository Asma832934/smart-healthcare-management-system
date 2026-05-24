const jwt = require('jsonwebtoken');
const { env } = require('../../config/env');
const { AppError } = require('../utils/AppError');

function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.toLowerCase().startsWith('bearer ')) {
      throw new AppError('Missing or invalid Authorization header', 401);
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, env.JWT_SECRET);

    req.user = {
      user_id: decoded.user_id,
      role_id: decoded.role_id,
      role_name: decoded.role_name,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { authMiddleware };

