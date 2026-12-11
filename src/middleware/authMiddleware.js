const jwt = require('jsonwebtoken');

// 3. Authentication Middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Авторизация токені жоқ. Алдымен дүкенге кіріңіз.');
    err.statusCode = 401; // Unauthorized
    return next(err);
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    const err = new Error('Жарамсыз немесе мерзімі өткен JWT токен.');
    err.statusCode = 401; // Unauthorized
    next(err);
  }
};

// 4. Authorization Middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const err = new Error('Құқығыңыз жеткіліксіз! Бұл әрекет тек Дүкен Әкімшісіне (admin) рұқсат етілген.');
      err.statusCode = 403; // Forbidden
      return next(err);
    }
    next();
  };
};

module.exports = { authenticate, authorize };
