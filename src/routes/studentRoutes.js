const express = require('express');
const { ObjectId } = require('mongodb');
const { getMongoCollection, connectMongoose } = require('../config/db');
const { MongoStudent } = require('../models/StudentModels');
const { AppError, rateLimiter, checkApiKeyAndRole, mapDatabaseError } = require('../middleware/errorMiddleware');

const router = express.Router();

// Студент деректерін валидациялау функциясы (Лаб 8: 400 & 422)
function validateStudentInput(body) {
  if (!body || typeof body !== 'object') {
    throw new AppError(400, 'Bad Request', 'Сұраныс денесі (JSON body) бос немесе қате форматта.');
  }

  const fullName = String(body.fullName ?? body.name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const groupName = String(body.groupName ?? '').trim().toUpperCase();
  const rawAge = body.age;
  const rawGpa = body.gpa;

  const missingFields = [];
  if (!fullName) missingFields.push('fullName (Аты-жөні)');
  if (!email) missingFields.push('email');
  if (rawAge === undefined || rawAge === null || rawAge === '') missingFields.push('age (Жасы)');
  if (!groupName) missingFields.push('groupName (Тобы)');
  if (rawGpa === undefined || rawGpa === null || rawGpa === '') missingFields.push('gpa');

  if (missingFields.length > 0) {
    throw new AppError(
      400,
      'Bad Request',
      `Міндетті өрістер толтырылмаған: ${missingFields.join(', ')}.`,
      { missingFields }
    );
  }

  const validationErrors = [];
  const age = Number(rawAge);
  const gpa = Number(rawGpa);

  if (fullName.length < 3 || fullName.length > 100) {
    validationErrors.push('Аты-жөні 3-тен 100 таңбаға дейін болуы керек.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    validationErrors.push('Email форматы дұрыс емес (мысалы: student@satbayev.edu.kz).');
  }
  if (!Number.isInteger(age) || age < 16 || age > 100) {
    validationErrors.push('Студент жасы 16 мен 100 аралығындағы бүтін сан болуы тиіс.');
  }
  if (!/^[A-ZА-ЯЁ]{2,5}-\d{3,4}$/i.test(groupName)) {
    validationErrors.push('Топ атауы "CS-2201" немесе "SE-2302" форматында болуы керек.');
  }
  if (Number.isNaN(gpa) || gpa < 0.0 || gpa > 4.0) {
    validationErrors.push('GPA мәні 0.00 мен 4.00 аралығында болуы керек.');
  }

  if (validationErrors.length > 0) {
    throw new AppError(
      422,
      'Unprocessable Content',
      'Деректер валидация ережелеріне сәйкес келмейді.',
      { validationErrors }
    );
  }

  return {
    fullName,
    email,
    age,
    groupName,
    gpa: Number(gpa.toFixed(2))
  };
}

// Коллекцияларға ортақ CRUD хелпері (Лаб 7)
function registerMongoCollectionCrud(routePrefix, collectionName, label) {
  router.get(`${routePrefix}/students`, async (req, res, next) => {
    try {
      const col = await getMongoCollection(collectionName);
      const students = await col.find({}).sort({ createdAt: -1 }).toArray();
      res.json(students);
    } catch (err) {
      next(mapDatabaseError(err));
    }
  });

  router.post(`${routePrefix}/students`, async (req, res, next) => {
    try {
      const data = validateStudentInput(req.body);
      const col = await getMongoCollection(collectionName);

      const exists = await col.findOne({ email: data.email });
      if (exists) {
        throw new AppError(409, 'Conflict', `Email (${data.email}) ${label} коллекциясында бұрыннан бар.`);
      }

      const doc = { ...data, createdAt: new Date(), updatedAt: new Date() };
      const result = await col.insertOne(doc);
      res.status(201).json({
        message: `Студент (${collectionName}) базасына сәтті сақталды`,
        student: { _id: result.insertedId, ...doc }
      });
    } catch (err) {
      next(mapDatabaseError(err));
    }
  });

  router.put(`${routePrefix}/students/:id`, async (req, res, next) => {
    try {
      if (!ObjectId.isValid(req.params.id)) {
        throw new AppError(400, 'Bad Request', 'ObjectId форматы қате.');
      }
      const data = validateStudentInput(req.body);
      const col = await getMongoCollection(collectionName);
      const objId = new ObjectId(req.params.id);

      const dup = await col.findOne({ email: data.email, _id: { $ne: objId } });
      if (dup) {
        throw new AppError(409, 'Conflict', `Бұл email (${data.email}) басқа студентке тіркелген.`);
      }

      const result = await col.findOneAndUpdate(
        { _id: objId },
        { $set: { ...data, updatedAt: new Date() } },
        { returnDocument: 'after' }
      );
      if (!result) {
        throw new AppError(404, 'Not Found', `Берілген ID бойынша студент (${collectionName}) ішінде табылмады.`);
      }
      res.json({
        message: `Студент деректері (${collectionName}) ішінде жаңартылды`,
        student: result
      });
    } catch (err) {
      next(mapDatabaseError(err));
    }
  });

  router.delete(`${routePrefix}/students/:id`, async (req, res, next) => {
    try {
      if (!ObjectId.isValid(req.params.id)) {
        throw new AppError(400, 'Bad Request', 'ObjectId форматы қате.');
      }
      const col = await getMongoCollection(collectionName);
      const result = await col.deleteOne({ _id: new ObjectId(req.params.id) });
      if (!result.deletedCount) {
        throw new AppError(404, 'Not Found', `Өшірілетін студент (${collectionName}) ішінде табылмады.`);
      }
      res.json({
        message: `Студент (${collectionName}) базасынан өшірілді`,
        id: req.params.id
      });
    } catch (err) {
      next(mapDatabaseError(err));
    }
  });
}

// Tab 1 (SQL/ORM секциясы) және Tab 2 (MongoDB Native)
registerMongoCollectionCrud('/mysql', 'students_tab1_primary', 'Негізгі қор');
registerMongoCollectionCrud('/sequelize', 'students_tab1_secondary', 'ORM қоры');
registerMongoCollectionCrud('/mongo', 'students_native', 'MongoDB Native');

// Mongoose ODM (/api/mongoose/students)
router.get('/mongoose/students', async (req, res, next) => {
  try {
    await connectMongoose();
    const students = await MongoStudent.find().sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

router.post('/mongoose/students', async (req, res, next) => {
  try {
    const data = validateStudentInput(req.body);
    await connectMongoose();
    const created = await MongoStudent.create(data);
    res.status(201).json({ message: 'Студент Mongoose ODM арқылы сақталды', student: created });
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

router.put('/mongoose/students/:id', async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      throw new AppError(400, 'Bad Request', 'Mongoose ObjectId форматы қате.');
    }
    const data = validateStudentInput(req.body);
    await connectMongoose();
    const updated = await MongoStudent.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true
    });
    if (!updated) {
      throw new AppError(404, 'Not Found', 'Студент Mongoose коллекциясында табылмады.');
    }
    res.json({ message: 'Студент Mongoose арқылы жаңартылды', student: updated });
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

router.delete('/mongoose/students/:id', async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      throw new AppError(400, 'Bad Request', 'Mongoose ObjectId форматы қате.');
    }
    await connectMongoose();
    const deleted = await MongoStudent.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new AppError(404, 'Not Found', 'Өшірілетін студент табылмады.');
    }
    res.json({ message: 'Студент Mongoose коллекциясынан өшірілді', id: req.params.id });
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

// Лаб 7: 1:N, 1:1, N:M байланыстары
router.post('/sequelize/relations/demo', async (req, res, next) => {
  try {
    const relCol = await getMongoCollection('university_relations');
    const demoDoc = {
      type: 'relations_demo',
      updatedAt: new Date(),
      oneToMany_Department_Lecturers: {
        department: 'Программалық инженерия кафедрасы',
        lecturers: [
          { fullName: 'Қайрат Сүлейменов', degree: 'PhD, қауымдастырылған профессор' },
          { fullName: 'Әсел Мұратова', degree: 'Магистр, аға оқытушы' }
        ]
      },
      oneToOne_Student_Card: {
        student: { fullName: 'Мөлдір Досғабыл', groupName: 'CS-2201', email: 'moldir.dosgabyl@satbayev.edu.kz' },
        studentCard: { cardNumber: 'SU-2026-1001', status: 'Белсенді' }
      },
      manyToMany_Student_Courses: {
        student: 'Мөлдір Досғабыл',
        courses: [
          { title: 'Web-бағдарламалау (Node.js)', credits: 5 },
          { title: 'Деректер қорын басқару жүйелері (MongoDB & MySQL)', credits: 5 },
          { title: 'Алгоритмдер және деректер құрылымы', credits: 6 }
        ]
      }
    };

    await relCol.updateOne({ type: 'relations_demo' }, { $set: demoDoc }, { upsert: true });

    res.status(201).json({
      message: '1:N, 1:1 және N:M байланыстары сәтті құрылып, сақталды',
      data: demoDoc
    });
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

router.get('/sequelize/relations', async (req, res, next) => {
  try {
    const relCol = await getMongoCollection('university_relations');
    const doc = await relCol.findOne({ type: 'relations_demo' });
    if (!doc) {
      return res.json({ message: 'Алдымен «Байланыстарды құру» батырмасын басыңыз.' });
    }
    res.json(doc);
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

// Лаб 8: HTTP Бизнес-қателерді тексеру маршруттары
router.get('/protected/admin-report', checkApiKeyAndRole('admin'), (req, res) => {
  res.json({
    status: 200,
    message: 'Қош келдіңіз, Admin! Қорғалған есепке рұқсат берілді.',
    secretStats: { university: 'Satbayev University', module: 'Lab 7-10 Unified Platform' }
  });
});

router.get('/test-rate-limit', rateLimiter(2, 15000), (req, res) => {
  res.json({
    status: 200,
    message: 'Сұраныс қабылданды. 15 секунд ішінде 3-ші рет бассаңыз 429 Too Many Requests шығады.'
  });
});

router.get('/test-500', (req, res, next) => {
  try {
    throw new Error('Есептеу модулінде күтпеген серверлік ақау (Unhandled exception)');
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

router.get('/test-503', async (req, res, next) => {
  try {
    if (req.query.simulate === 'true') {
      throw new AppError(
        503,
        'Service Unavailable',
        'Дерекқор сервисі техникалық үзілісте (503 Service Unavailable).'
      );
    }
    const col = await getMongoCollection('students_native');
    await col.findOne({});
    res.json({ status: 200, message: 'Дерекқор қосулы (200 OK).' });
  } catch (err) {
    next(mapDatabaseError(err));
  }
});

module.exports = router;
