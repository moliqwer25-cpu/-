const mongoose = require('mongoose');

// 503 Service Unavailable (Деректер қоры қосылмаған кезде)
const checkDbConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      code: 503,
      error: 'Service Unavailable',
      message: 'Кітап дүкенінің деректер қоры (MongoDB) уақытша қолжетімсіз.'
    });
  }
  next();
};

// Барлық 9 HTTP бизнес-қатесін өңдеу (400, 401, 403, 404, 409, 422, 429, 500, 503)
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Серверде күтпеген ішкі қате орын алды.';

  // Mongoose Validation Error -> 422 Unprocessable Content
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = Object.values(err.errors).map(val => val.message).join(' | ');
  }

  // MongoDB Duplicate Key -> 409 Conflict
  if (err.code === 11000) {
    statusCode = 409;
    message = 'Бұл email мекенжайы дүкенде бұрыннан тіркелген.';
  }

  // Қате ID -> 400 Bad Request
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Кітап ID форматы қате: ${err.value}`;
  }

  const httpStatusNames = {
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
    error: httpStatusNames[statusCode] || 'Error',
    message
  });
};

module.exports = { checkDbConnection, errorHandler };
