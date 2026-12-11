const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Ресурс атауы міндетті'],
    trim: true,
    minlength: [3, 'Атауы кемінде 3 әріп болуы керек']
  },
  category: {
    type: String,
    required: [true, 'Санатты таңдаңыз'],
    enum: {
      values: ['Электроника', 'Кітаптар', 'Бағдарламалық жасақтама', 'Басқа'],
      message: '{VALUE} — жарамсыз санат'
    }
  },
  price: {
    type: Number,
    required: [true, 'Бағасы міндетті'],
    min: [0, 'Баға теріс сан болмауы керек']
  },
  description: {
    type: String,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

module.exports = mongoose.model('Resource', resourceSchema);
