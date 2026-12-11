const express = require('express');
const Book = require('../models/Book');
const { authenticate, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// 3. GET /api/books (және /api/pecypc баламасы) - Барлық пайдаланушыларға ашық
router.get('/', async (req, res, next) => {
  try {
    const { genre, search } = req.query;
    const filter = {};
    if (genre && genre !== 'Барлығы') filter.genre = genre;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } }
      ];
    }
    const books = await Book.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: books.length, data: books });
  } catch (err) {
    next(err);
  }
});

// 5. POST /api/books - Тек Admin жаңа кітап қоса алады
router.post('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const colors = [
      'from-amber-600 to-orange-800',
      'from-sky-600 to-indigo-800',
      'from-emerald-600 to-teal-800',
      'from-purple-600 to-fuchsia-800',
      'from-rose-600 to-red-800'
    ];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const book = await Book.create({
      ...req.body,
      coverColor: req.body.coverColor || randomColor,
      createdBy: req.user.id
    });
    res.status(201).json({ success: true, message: 'Жаңа кітап сөреге қосылды!', data: book });
  } catch (err) {
    next(err);
  }
});

// 6. PUT /api/books/:id - Тек Admin кітапты өңдей алады
router.put('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const updated = await Book.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) {
      const err = new Error('Жаңартылатын кітап табылмады.');
      err.statusCode = 404; // Not Found
      return next(err);
    }
    res.status(200).json({ success: true, message: 'Кітап мәліметтері жаңартылды!', data: updated });
  } catch (err) {
    next(err);
  }
});

// 7. DELETE /api/books/:id - Тек Admin кітапты өшіре алады
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const deleted = await Book.findByIdAndDelete(req.params.id);
    if (!deleted) {
      const err = new Error('Өшірілетін кітап табылмады.');
      err.statusCode = 404; // Not Found
      return next(err);
    }
    res.status(200).json({ success: true, message: 'Кітап дүкен сөресінен алынды.' });
  } catch (err) {
    next(err);
  }
});

// Сатып алу (Customer және Admin үшін қолжетімді әрекет)
router.post('/:id/buy', authenticate, async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      const err = new Error('Кітап табылмады.');
      err.statusCode = 404;
      return next(err);
    }
    if (book.stock <= 0) {
      const err = new Error('Бұл кітап қоймада таусылып қалды.');
      err.statusCode = 400;
      return next(err);
    }
    book.stock -= 1;
    await book.save();
    res.status(200).json({
      success: true,
      message: `«${book.title}» кітабы сәтті сатып алынды!`,
      data: book
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
