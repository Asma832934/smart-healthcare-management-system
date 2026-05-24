const { AppError } = require('../utils/AppError');

function notFoundHandler(req, res, next) {
  next(new AppError(`Not found: ${req.method} ${req.originalUrl}`, 404));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details;

  // JSON parse errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload';
  }

  // JWT errors
  if (err && err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  if (err && err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err && err.name === 'NotBeforeError') {
    statusCode = 401;
    message = 'Token not active';
  }

  // MySQL duplicate entry
  if (err && err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'Duplicate entry';
    details = err.sqlMessage;
  }

  const payload = {
    success: false,
    message,
  };
  if (details && process.env.NODE_ENV !== 'production') payload.details = details;

  res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };

