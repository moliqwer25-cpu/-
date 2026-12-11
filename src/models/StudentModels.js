const { DataTypes } = require('sequelize');
const { mongoose, sequelize } = require('../config/db');

// 1. MONGOOSE МОДЕЛІ (Студент) + ВАЛИДАЦИЯ
const studentMongoSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Студенттің аты-жөні міндетті'],
      trim: true,
      minlength: [3, 'Аты-жөні кемінде 3 таңбадан тұруы керек'],
      maxlength: [100, 'Аты-жөні 100 таңбадан аспауы керек']
    },
    email: {
      type: String,
      required: [true, 'Email міндетті'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email форматы дұрыс емес']
    },
    age: {
      type: Number,
      required: [true, 'Жасы міндетті'],
      min: [16, 'Студент жасы 16-дан кем болмауы керек'],
      max: [100, 'Студент жасы 100-ден аспауы керек'],
      validate: {
        validator: Number.isInteger,
        message: 'Жасы бүтін сан болуы тиіс'
      }
    },
    groupName: {
      type: String,
      required: [true, 'Тобы міндетті'],
      trim: true,
      uppercase: true,
      match: [/^[A-ZА-ЯЁ]{2,5}-\d{3,4}$/i, 'Топ форматы мысалы: CS-2201 болуы керек']
    },
    gpa: {
      type: Number,
      required: [true, 'GPA міндетті'],
      min: [0.0, 'GPA 0.00-ден кем болмайды'],
      max: [4.0, 'GPA 4.00-ден аспайды'],
      default: 3.0
    }
  },
  { timestamps: true, versionKey: false }
);

const MongoStudent =
  mongoose.models.MongoStudent ||
  mongoose.model('MongoStudent', studentMongoSchema, 'students_mongoose');

// 2. SEQUELIZE МОДЕЛІ (Студент) + ВАЛИДАЦИЯ
const SqlStudent = sequelize.define(
  'SqlStudent',
  {
    fullName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Студенттің аты-жөні бос болмауы керек' },
        len: { args: [3, 100], msg: 'Аты-жөні 3–100 таңба аралығында болуы керек' }
      }
    },
    email: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: { msg: 'Бұл email базада тіркелген' },
      validate: {
        isEmail: { msg: 'Email форматы қате' }
      }
    },
    age: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: 'Жасы бүтін сан болуы тиіс' },
        min: { args: [16], msg: 'Жасы кемінде 16 болуы керек' },
        max: { args: [100], msg: 'Жасы 100-ден аспауы керек' }
      }
    },
    groupName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        is: {
          args: /^[A-ZА-ЯЁ]{2,5}-\d{3,4}$/i,
          msg: 'Топ форматы CS-2201 түрінде болуы керек'
        }
      }
    },
    gpa: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 3.0,
      validate: {
        isFloat: { msg: 'GPA нақты сан болуы керек' },
        min: { args: [0.0], msg: 'GPA 0.00-ден кем болмауы керек' },
        max: { args: [4.0], msg: 'GPA 4.00-ден аспауы керек' }
      }
    }
  },
  {
    tableName: 'students_sequelize',
    timestamps: true
  }
);

// 3. SEQUELIZE БАЙЛАНЫСТАРЫ (1:N, 1:1, N:M)
const Department = sequelize.define(
  'Department',
  { name: { type: DataTypes.STRING(120), allowNull: false } },
  { tableName: 'departments', timestamps: false }
);

const Lecturer = sequelize.define(
  'Lecturer',
  {
    fullName: { type: DataTypes.STRING(100), allowNull: false },
    degree: { type: DataTypes.STRING(80), allowNull: false }
  },
  { tableName: 'lecturers', timestamps: false }
);

Department.hasMany(Lecturer, { foreignKey: 'departmentId', onDelete: 'CASCADE' });
Lecturer.belongsTo(Department, { foreignKey: 'departmentId' });

const StudentCard = sequelize.define(
  'StudentCard',
  {
    cardNumber: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Белсенді' }
  },
  { tableName: 'student_cards', timestamps: false }
);

SqlStudent.hasOne(StudentCard, { foreignKey: { name: 'studentId', unique: true }, onDelete: 'CASCADE' });
StudentCard.belongsTo(SqlStudent, { foreignKey: 'studentId' });

const Course = sequelize.define(
  'Course',
  {
    title: { type: DataTypes.STRING(120), allowNull: false },
    credits: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 }
  },
  { tableName: 'courses', timestamps: false }
);

SqlStudent.belongsToMany(Course, { through: 'StudentCourses', as: 'courses' });
Course.belongsToMany(SqlStudent, { through: 'StudentCourses', as: 'students' });

module.exports = {
  MongoStudent,
  SqlStudent,
  Department,
  Lecturer,
  StudentCard,
  Course
};
