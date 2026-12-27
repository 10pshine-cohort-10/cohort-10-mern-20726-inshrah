const path = require('path');
const dotenv = require('dotenv');

const testDatabaseValue = process.env.TEST_DB_NAME;
const applicationDatabaseValue = process.env.DB_NAME;

if (testDatabaseValue !== undefined && testDatabaseValue.trim() === '') {
  throw new Error(
    'TEST_DB_NAME must not be blank when running backend tests. Refusing to use the application database.',
  );
}

if (
  applicationDatabaseValue !== undefined &&
  applicationDatabaseValue.trim() === ''
) {
  throw new Error(
    'DB_NAME must not be blank when running backend tests. Refusing to use the application database.',
  );
}

dotenv.config({ path: path.join(__dirname, '..', '.env.test') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

process.env.NODE_ENV = 'test';

const testDatabaseName = process.env.TEST_DB_NAME?.trim();
const applicationDatabaseName = process.env.DB_NAME?.trim();

if (!testDatabaseName) {
  throw new Error(
    'TEST_DB_NAME is required and must not be blank when running backend tests. Refusing to use the application database.',
  );
}

if (!applicationDatabaseName) {
  throw new Error(
    'DB_NAME is required and must not be blank when running backend tests. Refusing to use the application database.',
  );
}

if (testDatabaseName.toLowerCase() === applicationDatabaseName.toLowerCase()) {
  throw new Error(
    'TEST_DB_NAME must be different from DB_NAME. Refusing to run backend tests against the application database.',
  );
}

if (typeof global.after === 'function') {
  const pool = require('../src/config/database');
  global.after(async function closeTestDatabasePool() {
    await pool.end();
  });
}
