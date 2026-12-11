const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        status: 403,
        error: 'Forbidden',
        message: 'Құқығыңыз жеткіліксіз! Бұл әрекет тек Сатушыға (admin) рұқсат етілген (403 Forbidden).'
      });
    }
    next();
  };
};

module.exports = authorizeRoles;
