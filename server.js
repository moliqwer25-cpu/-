require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const path = require('path');

const User = require('./models/User');
const Resource = require('./models/Resource');
const { authenticate, authorize } = require('./middleware/auth');
const { checkDbConnection, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 429 Too Many Requests (№8 зертханалық жұмыс)
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 минут
  max: 60, // 1 минутта максимум 60 сұраныс
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      code: 429,
      error: 'Too Many Requests',
      message: 'Сұраныстар саны тым көп. 1 минуттан кейін қайталап көріңіз.'
    });
  }
});
app.use('/api', apiLimiter);

// Деректер қорына қосылу (№7 зертханалық жұмыс)
mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB деректер қорына сәтті қосылды');
    // Жүйеде ең болмағанда 1 әкімші болуы үшін әдепкі admin құру
    const adminExists = await User.findOne({ email: 'admin@mail.kz' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'Бас Әкімші',
        email: 'admin@mail.kz',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('👑 Әдепкі Admin жасалды: admin@mail.kz / admin123');
    }
  })
  .catch(err => console.error('❌ MongoDB қосылу қатесі:', err.message));

// Барлық /api сұраныстары үшін ДҚ күйін тексеру (503)
app.use('/api', checkDbConnection);

// 1. POST /api/register - Тіркелу
app.post('/api/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      const err = new Error('Барлық міндетті өрістерді (name, email, password) толтырыңыз.');
      err.statusCode = 400; // Bad Request
      return next(err);
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email)) {
      const err = new Error('Email форматы дұрыс емес.');
      err.statusCode = 400; // Bad Request
      return next(err);
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      const err = new Error('Бұл email бұрын тіркелген.');
      err.statusCode = 409; // Conflict
      return next(err);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    // Клиент role жіберсе де, қауіпсіздік үшін әрқашан 'customer' тағайындалады
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'customer'
    });

    res.status(201).json({
      success: true,
      message: 'Пайдаланушы сәтті тіркелді',
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

// 2. POST /api/login - Жүйеге кіру
app.post('/api/login', async (req, res, next) => {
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
      { expiresIn: '2h' }
    );

    res.status(200).json({
      success: true,
      message: 'Жүйеге сәтті кірдіңіз',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

// 4. GET /api/profile - Аутентификациядан өткен қолданушы профилі
app.get('/api/profile', authenticate, async (req, res, next) => {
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

// 3. GET /api/resource - Барлық пайдаланушыларға қолжетімді
app.get(['/api/resource', '/api/pecypc'], async (req, res, next) => {
  try {
    const items = await Resource.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
});

// 5. POST /api/resource - Тек admin ресурс қоса алады
app.post(['/api/resource', '/api/pecypc'], authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { title, category, price, description } = req.body;
    const item = await Resource.create({
      title,
      category,
      price,
      description,
      createdBy: req.user.id
    });
    res.status(201).json({ success: true, message: 'Ресурс сәтті қосылды', data: item });
  } catch (err) {
    next(err);
  }
});

// 6. PUT /api/resource/:id - Тек admin жаңарта алады
app.put(['/api/resource/:id', '/api/pecypc/:id'], authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const updated = await Resource.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) {
      const err = new Error('Жаңартылатын ресурс табылмады.');
      err.statusCode = 404; // Not Found
      return next(err);
    }
    res.status(200).json({ success: true, message: 'Ресурс жаңартылды', data: updated });
  } catch (err) {
    next(err);
  }
});

// 7. DELETE /api/resource/:id - Тек admin жоя алады
app.delete(['/api/resource/:id', '/api/pecypc/:id'], authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const deleted = await Resource.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const err = new Error('Жойылатын ресурс табылмады.');
      err.statusCode = 404; // Not Found
      return next(err);
    }
    res.status(200).json({ success: true, message: 'Ресурс сәтті жойылды' });
  } catch (err) {
    next(err);
  }
});

// 500 Internal Server Error тестілеу маршруты
app.get('/api/test-500', (req, res, next) => {
  next(new Error('Жасанды 500 сервер қатесі'));
});

// Белгісіз API маршруттары үшін -> 404 Not Found
app.use('/api/*', (req, res, next) => {
  const err = new Error(`Маршрут табылмады: ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
});

// Қателерді өңдеу Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Бірыңғай жоба іске қосылды: http://localhost:${PORT}`);
});
