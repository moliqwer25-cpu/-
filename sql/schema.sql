-- MySQL Workbench-те бір рет орындаңыз (немесе сервер автоматты түрде жасайды).
CREATE DATABASE IF NOT EXISTS university_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE university_db;

CREATE TABLE IF NOT EXISTS students_mysql (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  age INT NOT NULL,
  group_name VARCHAR(50) NOT NULL,
  gpa DECIMAL(3, 2) NOT NULL DEFAULT 3.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO students_mysql (full_name, email, age, group_name, gpa) VALUES
('Мөлдір Досғабыл', 'moldir.dosgabyl@satbayev.edu.kz', 20, 'CS-2201', 3.85),
('Айдар Серікұлы', 'aidar.serik@satbayev.edu.kz', 21, 'CS-2201', 3.40),
('Аружан Нұрланқызы', 'aruzhan.nurlan@satbayev.edu.kz', 19, 'SE-2302', 3.92);
