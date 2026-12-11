require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const path = require('path');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const { checkDbConnection, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// 429 Too Many Requests (№8 зертханалық жұмыс)
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 80,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      code: 429,
      error: 'Too Many Requests',
      message: 'Сұраныстар шегінен астыңыз (429). 1 минуттан кейін қайталаңыз.'
    });
  }
});
app.use('/api', apiLimiter);

// Деректер қорына қосылу (№7 зертханалық жұмыс)
connectDB();

// 503 Service Unavailable тексерісі
app.use('/api', checkDbConnection);

// API маршруттары
app.use('/api', authRoutes);
app.use(['/api/books', '/api/resource', '/api/pecypc'], bookRoutes);

// 500 Internal Server Error тестілеу маршруты
app.get('/api/test-500', (req, res, next) => {
  next(new Error('Кітап дүкені серверінде жасанды 500 ақауы орын алды'));
});

// Белгісіз API маршруттары -> 404 Not Found
app.use('/api/*', (req, res, next) => {
  const err = new Error(`Сұралған API мекенжайы табылмады: ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
});

// Орталықтандырылған қателерді өңдеу Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`📚 KitapStore дүкені іске қосылды: http://localhost:${PORT}`);
});
