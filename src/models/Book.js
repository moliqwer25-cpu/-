const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Кітап атауы міндетті'],
    trim: true,
    minlength: [2, 'Кітап атауы кемінде 2 әріп болуы керек']
  },
  author: {
    type: String,
    required: [true, 'Автордың аты-жөні міндетті'],
    trim: true,
    minlength: [2, 'Автор аты кемінде 2 әріп болуы керек']
  },
  genre: {
    type: String,
    required: [true, 'Жанрды таңдаңыз'],
    enum: {
      values: ['Классика', 'IT және Бағдарламалау', 'Тарихи роман', 'Психология және Даму', 'Балалар әдебиеті'],
      message: '{VALUE} — дүкенде мұндай жанр жоқ'
    }
  },
  price: {
    type: Number,
    required: [true, 'Бағасы міндетті'],
    min: [100, 'Кітап бағасы кемінде 100 ₸ болуы керек']
  },
  stock: {
    type: Number,
    default: 10,
    min: [0, 'Қордағы кітап саны теріс болмауы керек']
  },
  rating: {
    type: Number,
    default: 4.8,
    min: 1,
    max: 5
  },
  coverColor: {
    type: String,
    default: 'from-indigo-600 to-blue-800'
  },
  description: {
    type: String,
    default: 'Қызықты әрі мазмұнды басылым.'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

module.exports = mongoose.model('Book', bookSchema);
