const { AppError } = require('../utils/AppError');

function roleMiddleware(...allowedRoles) {
  return function roleGuard(req, res, next) {
    const roleName = req.user?.role_name;
    if (!roleName) return next(new AppError('Unauthorized', 401));

    if (!allowedRoles.includes(roleName)) {
      return next(new AppError('Forbidden', 403));
    }
    return next();
  };
}

module.exports = { roleMiddleware };

