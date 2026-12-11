require('dotenv').config();
const seedAllData = require('../src/config/seed');

(async () => {
  await seedAllData();
  process.exit(0);
})();
