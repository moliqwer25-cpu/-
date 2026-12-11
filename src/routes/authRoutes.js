const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

// 1. POST /api/register - Оқырманды тіркеу
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      const err = new Error('Барлық міндетті өрістерді (Аты-жөні, Email, Пароль) толтырыңыз.');
      err.statusCode = 400; // Bad Request
      return next(err);
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      const err = new Error('Email форматы дұрыс емес.');
      err.statusCode = 400; // Bad Request
      return next(err);
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      const err = new Error('Бұл email бұрын тіркелген. Басқа email қолданыңыз.');
      err.statusCode = 409; // Conflict
      return next(err);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    // Қауіпсіздік талабы: жаңа пайдаланушыға тек customer рөлі беріледі
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'customer'
    });

    res.status(201).json({
      success: true,
      message: 'Тіркелу сәтті аяқталды! Енді жүйеге кіре аласыз.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

// 2. POST /api/login - Дүкенге кіру
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      const err = new Error('Email және пароль енгізіңіз.');
      err.statusCode = 400;
      return next(err);
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      const err = new Error('Email немесе пароль қате.');
      err.statusCode = 401; // Unauthorized
      return next(err);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const err = new Error('Email немесе пароль қате.');
      err.statusCode = 401; // Unauthorized
      return next(err);
    }

    const token = jwt.sign(
      { id: user._id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '4h' }
    );

    res.status(200).json({
      success: true,
      message: `Қош келдіңіз, ${user.name}!`,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

// 4. GET /api/profile - Жеке кабинет
router.get('/profile', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      const err = new Error('Пайдаланушы табылмады.');
      err.statusCode = 404; // Not Found
      return next(err);
    }
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
