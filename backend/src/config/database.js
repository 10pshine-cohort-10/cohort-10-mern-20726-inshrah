const dotenv = require('dotenv');

if (process.env.NODE_ENV === 'test') {
  dotenv.config({ path: '.env.test' });
}
dotenv.config();

const { Pool } = require('pg');

function getDatabaseName() {
  if (process.env.NODE_ENV === 'test') {
    const testDatabaseName = process.env.TEST_DB_NAME?.trim();
    const applicationDatabaseName = process.env.DB_NAME?.trim();

    if (!testDatabaseName) {
      throw new Error(
        'TEST_DB_NAME is required and must not be blank when NODE_ENV=test. Refusing to use the application database.',
      );
    }

    if (!applicationDatabaseName) {
      throw new Error(
        'DB_NAME is required and must not be blank when NODE_ENV=test. Refusing to use the application database.',
      );
    }

    if (testDatabaseName.toLowerCase() === applicationDatabaseName.toLowerCase()) {
      throw new Error(
        'TEST_DB_NAME must be different from DB_NAME. Refusing to run against the application database.',
      );
    }

    return testDatabaseName;
  }

  const applicationDatabaseName = process.env.DB_NAME?.trim();
  if (!applicationDatabaseName) {
    throw new Error('DB_NAME is required outside test mode.');
  }
  return applicationDatabaseName;
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: getDatabaseName(),
});

pool.on('error', (error) => {
  console.error('Unexpected database error:', error);
});

module.exports = pool;
