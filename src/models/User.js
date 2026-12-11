const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Аты-жөні міндетті түрде толтырылуы керек'],
    trim: true,
    minlength: [2, 'Аты кемінде 2 әріптен тұруы керек']
  },
  email: {
    type: String,
    required: [true, 'Email міндетті түрде толтырылуы керек'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Email форматы қате (мысалы: user@kitap.kz)']
  },
  password: {
    type: String,
    required: [true, 'Пароль міндетті'],
    minlength: [6, 'Пароль кемінде 6 таңбадан тұруы керек']
  },
  role: {
    type: String,
    enum: ['customer', 'admin'],
    default: 'customer'
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
