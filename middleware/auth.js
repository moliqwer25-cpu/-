const jwt = require('jsonwebtoken');

// 3. Authentication Middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Токен табылмады. Жүйеге кіріңіз.');
    err.statusCode = 401; // Unauthorized
    return next(err);
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, role, name }
    next();
  } catch (error) {
    const err = new Error('Жарамсыз немесе мерзімі өткен JWT токен.');
    err.statusCode = 401; // Unauthorized
    next(err);
  }
};

// 4. Authorization Middleware
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const err = new Error('Бұл әрекетті орындауға құқығыңыз жоқ (Тек Admin үшін).');
      err.statusCode = 403; // Forbidden
      return next(err);
    }
    next();
  };
};

module.exports = { authenticate, authorize };
