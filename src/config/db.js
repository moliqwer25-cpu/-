const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Book = require('../models/Book');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB (KitapStore DB) сәтті қосылды');
    await seedInitialData();
  } catch (err) {
    console.error('❌ MongoDB қосылу қатесі:', err.message);
  }
};

const seedInitialData = async () => {
  // Әдепкі Admin және Customer құру
  const adminEmail = 'admin@kitap.kz';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    admin = await User.create({
      name: 'Бас Кітапханашы (Admin)',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin'
    });
    console.log('👑 Admin дайын: admin@kitap.kz / admin123');
  }

  const customerEmail = 'reader@kitap.kz';
  const customerExists = await User.findOne({ email: customerEmail });
  if (!customerExists) {
    const hashedPassword = await bcrypt.hash('reader123', 10);
    await User.create({
      name: 'Айдос Оқырман',
      email: customerEmail,
      password: hashedPassword,
      role: 'customer'
    });
    console.log('👤 Customer дайын: reader@kitap.kz / reader123');
  }

  // Дүкен сөресі бос болса, бастапқы кітаптарды қосу
  const booksCount = await Book.countDocuments();
  if (booksCount === 0) {
    await Book.insertMany([
      {
        title: 'Абай жолы (1-кітап)',
        author: 'Мұхтар Әуезов',
        genre: 'Классика',
        price: 5500,
        stock: 15,
        rating: 5.0,
        coverColor: 'from-amber-600 to-orange-800',
        description: 'Қазақ әдебиетінің шоқтығы биік роман-эпопеясы. Ұлы Абайдың жастық шағы мен өсу жолы.',
        createdBy: admin._id
      },
      {
        title: 'Clean Code (Таза код)',
        author: 'Роберт Мартин',
        genre: 'IT және Бағдарламалау',
        price: 12900,
        stock: 8,
        rating: 4.9,
        coverColor: 'from-sky-600 to-indigo-800',
        description: 'Бағдарламашыларға арналған сапалы, оқылымды әрі кәсіби код жазу нұсқаулығы.',
        createdBy: admin._id
      },
      {
        title: 'Көшпенділер',
        author: 'Ілияс Есенберлин',
        genre: 'Тарихи роман',
        price: 6800,
        stock: 12,
        rating: 4.8,
        coverColor: 'from-emerald-600 to-teal-800',
        description: 'Қазақ хандығының қалыптасуы мен XV–XIX ғасырлардағы тарихи оқиғалар желісі.',
        createdBy: admin._id
      },
      {
        title: 'Атомдық әдеттер',
        author: 'Джеймс Клир',
        genre: 'Психология және Даму',
        price: 4900,
        stock: 20,
        rating: 4.9,
        coverColor: 'from-purple-600 to-fuchsia-800',
        description: 'Күнделікті кішкентай өзгерістер арқылы үлкен нәтижеге жетудің ғылыми әдістері.',
        createdBy: admin._id
      }
    ]);
    console.log('📚 Бастапқы 4 кітап каталогқа енгізілді');
  }
};

module.exports = connectDB;
