// server/middleware/errorHandler.js
const logger = require('../utils/logger');
const { IS_DEV } = require('../config/env');

// 404 handler
const notFound = (req, res, next) => {
  const err = new Error(`Not Found — ${req.originalUrl}`);
  err.status = 404;
  next(err);
};

// Global error handler
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status || err.statusCode || 500;

  logger.error(`${status} ${req.method} ${req.originalUrl} — ${err.message}`, {
    stack: err.stack,
    body:  req.body,
  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: Object.values(err.errors).map(e => e.message).join(', '),
    });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(400).json({ message: `${field} already exists` });
  }

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'File size too large' });
  }

  res.status(status).json({
    message: err.message || 'Internal Server Error',
    ...(IS_DEV && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
