const mongoose = require('mongoose');

// 503 Service Unavailable (Деректер қоры қосылмаған жағдайда)
const checkDbConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: 503,
      error: 'Service Unavailable',
      message: 'Деректер қорымен (MongoDB) байланыс үзілген немесе қосылмаған.'
    });
  }
  next();
};

// Орталықтандырылған қателерді өңдегіш (400, 401, 403, 404, 409, 422, 429, 500, 503)
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let errorName = err.name || 'Internal Server Error';
  let message = err.message || 'Серверде ішкі қате орын алды';

  // Mongoose Validation Error -> 422 Unprocessable Content
  if (err.name === 'ValidationError') {
    statusCode = 422;
    errorName = 'Unprocessable Content';
    message = Object.values(err.errors).map(val => val.message).join('; ');
  }

  // MongoDB Duplicate Key (мысалы, Email тіркелген) -> 409 Conflict
  if (err.code === 11000) {
    statusCode = 409;
    errorName = 'Conflict';
    message = 'Бұл email жүйеде бұрыннан тіркелген.';
  }

  // Қате ObjectId форматы -> 400 Bad Request
  if (err.name === 'CastError') {
    statusCode = 400;
    errorName = 'Bad Request';
    message = `Жарамсыз ID форматы: ${err.value}`;
  }

  const statusNames = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    422: 'Unprocessable Content',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    503: 'Service Unavailable'
  };

  res.status(statusCode).json({
    success: false,
    code: statusCode,
    error: statusNames[statusCode] || errorName,
    message
  });
};

module.exports = { checkDbConnection, errorHandler };
