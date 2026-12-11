const bcrypt = require('bcryptjs');
const { getMongoCollection, connectMongoose } = require('./db');
const { MongoStudent } = require('../models/StudentModels');
const User = require('../models/User');
const Book = require('../models/Book');

async function seedAllData() {
  try {
    // 1. Лаб 7-8 Студенттер деректерін толтыру
    const col1 = await getMongoCollection('students_tab1_primary');
    if ((await col1.countDocuments()) === 0) {
      await col1.insertMany([
        { fullName: 'Мөлдір Досғабыл', email: 'moldir.dosgabyl@satbayev.edu.kz', age: 20, groupName: 'CS-2201', gpa: 3.85, createdAt: new Date() },
        { fullName: 'Ернар Төлеуов', email: 'ernar.toleuov@satbayev.edu.kz', age: 21, groupName: 'CS-2201', gpa: 3.55, createdAt: new Date() }
      ]);
    }

    const col2 = await getMongoCollection('students_tab1_secondary');
    if ((await col2.countDocuments()) === 0) {
      await col2.insertMany([
        { fullName: 'Диана Қасымова', email: 'diana.kasymova@satbayev.edu.kz', age: 19, groupName: 'SE-2301', gpa: 3.78, createdAt: new Date() }
      ]);
    }

    const nativeCol = await getMongoCollection('students_native');
    if ((await nativeCol.countDocuments()) === 0) {
      await nativeCol.insertMany([
        { fullName: 'Мөлдір Досғабыл', email: 'moldir.dosgabyl@satbayev.edu.kz', age: 20, groupName: 'CS-2201', gpa: 3.85, createdAt: new Date() },
        { fullName: 'Санжар Әлімов', email: 'sanzhar.alimov@satbayev.edu.kz', age: 20, groupName: 'CS-2202', gpa: 3.60, createdAt: new Date() }
      ]);
    }

    await connectMongoose();
    if ((await MongoStudent.countDocuments()) === 0) {
      await MongoStudent.create([
        { fullName: 'Мөлдір Досғабыл', email: 'moldir.dosgabyl@satbayev.edu.kz', age: 20, groupName: 'CS-2201', gpa: 3.85 },
        { fullName: 'Әмина Болатқызы', email: 'amina.bolat@satbayev.edu.kz', age: 21, groupName: 'IS-2203', gpa: 3.90 }
      ]);
    }

    // 2. Лаб 9-10 Кітап дүкені Admin және бастапқы кітаптарды толтыру
    const sellerEmail = process.env.ADMIN_EMAIL || 'seller@kitap.kz';
    const sellerPassword = process.env.ADMIN_PASSWORD || 'Seller12345!';

    let seller = await User.findOne({ email: sellerEmail });
    if (!seller) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(sellerPassword, salt);
      seller = await User.create({
        name: 'Айбек Сатушы (Бас Әкімші)',
        email: sellerEmail,
        password: hashedPassword,
        role: 'admin'
      });
      console.log(`[Seed] Admin (Сатушы) құрылды: ${sellerEmail} / ${sellerPassword}`);
    }

    if ((await Book.countDocuments()) === 0) {
      await Book.insertMany([
        {
          title: 'Абай жолы (1-том)',
          author: 'Мұхтар Әуезов',
          genre: 'Тарихи роман',
          description: 'Қазақ халқының ұлы ақыны Абай Құнанбайұлының өмірі мен заманы туралы эпопея.',
          price: 4500,
          coverColor: '#7c2d12',
          addedBy: seller._id
        },
        {
          title: 'Көшпенділер',
          author: 'Ілияс Есенберлин',
          genre: 'Тарихи трилогия',
          description: 'XV–XIX ғасырлардағы Қазақ хандығының қалыптасуы мен күресі баяндалады.',
          price: 5200,
          coverColor: '#1e3a8a',
          addedBy: seller._id
        },
        {
          title: 'Clean Code (Таза код)',
          author: 'Роберт Мартин',
          genre: 'IT және Бағдарламалау',
          description: 'Кәсіби бағдарламашыларға арналған сапалы код жазу қағидалары.',
          price: 8900,
          coverColor: '#065f46',
          addedBy: seller._id
        },
        {
          title: 'Атомдық әдеттер',
          author: 'Джеймс Клир',
          genre: 'Өзін-өзі дамыту',
          description: 'Күнделікті кішкентай әдеттер арқылы үлкен нәтижеге жету әдістемесі.',
          price: 4900,
          coverColor: '#4c1d95',
          addedBy: seller._id
        }
      ]);
      console.log('[Seed] «Кітап Әлемі» сөресіне 4 кітап қосылды.');
    }

    console.log('[MongoDB] Лаб 7–8 (Студенттер) және Лаб 9–10 (Кітап дүкені) деректері дайын!');
  } catch (err) {
    console.warn('[Seed ескерту]:', err.message);
  }
}

module.exports = seedAllData;
