require('dotenv').config({ path: '.env.test' });
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const MIGRATIONS_DIRECTORY = path.join(__dirname, '..', 'migrations');
const MIGRATION_LOCK_NAME = 'notes-app-pr7-migrations';

function getDatabaseName() {
  if (process.env.NODE_ENV === 'test') {
    const testDatabaseName = process.env.TEST_DB_NAME?.trim();
    const applicationDatabaseName = process.env.DB_NAME?.trim();

    if (!testDatabaseName) {
      throw new Error(
        'TEST_DB_NAME is required and must not be blank when NODE_ENV=test. Refusing to migrate the application database.',
      );
    }

    if (!applicationDatabaseName) {
      throw new Error(
        'DB_NAME is required and must not be blank when NODE_ENV=test. Refusing to migrate the application database.',
      );
    }

    if (testDatabaseName.toLowerCase() === applicationDatabaseName.toLowerCase()) {
      throw new Error(
        'TEST_DB_NAME must be different from DB_NAME. Refusing to migrate the application database.',
      );
    }

    return testDatabaseName;
  }

  const applicationDatabaseName = process.env.DB_NAME?.trim();
  if (!applicationDatabaseName) {
    throw new Error(
      'DB_NAME is required for migrations outside test mode.',
    );
  }
  return applicationDatabaseName;
}

function createClient() {
  return new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: getDatabaseName(),
  });
}

function getMigrationFiles(direction) {
  if (!fs.existsSync(MIGRATIONS_DIRECTORY)) {
    throw new Error(`Migrations directory not found: ${MIGRATIONS_DIRECTORY}`);
  }

  const suffix = `.${direction}.sql`;
  return fs
    .readdirSync(MIGRATIONS_DIRECTORY)
    .filter((file) => file.endsWith(suffix))
    .map((file) => {
      const match = new RegExp(
        `^(\\d+)_.+\\.${direction}\\.sql$`,
      ).exec(file);
      if (!match) {
        throw new Error(`Invalid migration filename: ${file}`);
      }
      return {
        version: match[1],
        file,
        sql: fs.readFileSync(path.join(MIGRATIONS_DIRECTORY, file), 'utf8'),
      };
    })
    .sort((first, second) => first.version.localeCompare(second.version));
}

function hasLaterAppliedMigration(appliedVersions, migrationVersion) {
  const targetVersion = BigInt(migrationVersion);
  return appliedVersions.some(
    (version) => BigInt(version) > targetVersion,
  );
}

async function bootstrapLedger(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      name text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function isMigrationApplied(client, version) {
  const result = await client.query(
    'SELECT 1 FROM schema_migrations WHERE version = $1',
    [version],
  );
  return result.rowCount > 0;
}

async function runUp(client) {
  const migrations = getMigrationFiles('up');

  for (const migration of migrations) {
    if (await isMigrationApplied(client, migration.version)) {
      console.log(`Skipping already-applied migration ${migration.version}`);
      continue;
    }

    await client.query(migration.sql);
    await client.query(
      'INSERT INTO schema_migrations (version, name) VALUES ($1, $2)',
      [migration.version, migration.file],
    );
    console.log(`Applied migration ${migration.version}`);
  }
}

async function runRollback(client, requestedVersion) {
  if (!requestedVersion) {
    throw new Error(
      'Rollback requires --to=<migration-version>, for example: npm run migrate:down -- --to=0001',
    );
  }

  const normalizedVersion = requestedVersion.replace(/^--to=/, '').replace(/=/, '');
  const downMigrations = getMigrationFiles('down');
  const migration = downMigrations.find(
    (candidate) => candidate.version === normalizedVersion,
  );

  if (!migration) {
    throw new Error(`Migration ${normalizedVersion} has no matching down migration.`);
  }

  if (!(await isMigrationApplied(client, normalizedVersion))) {
    console.log(`Migration ${normalizedVersion} is not applied; nothing to roll back.`);
    return;
  }

  const appliedVersionsResult = await client.query(
    'SELECT version FROM schema_migrations',
  );
  if (
    hasLaterAppliedMigration(
      appliedVersionsResult.rows.map((row) => row.version),
      normalizedVersion,
    )
  ) {
    throw new Error(
      `Cannot roll back migration ${normalizedVersion} while a later migration is applied. Roll back later migrations first.`,
    );
  }

  await client.query(migration.sql);
  await client.query(
    'DELETE FROM schema_migrations WHERE version = $1',
    [normalizedVersion],
  );
  console.log(`Rolled back migration ${normalizedVersion}`);
}

async function main() {
  const command = process.argv[2];
  const rollbackArgument = process.argv.find((argument) =>
    argument.startsWith('--to='),
  );

  if (!['up', 'rollback'].includes(command)) {
    throw new Error(
      'Usage: node scripts/migrate.cjs up | node scripts/migrate.cjs rollback --to=0001',
    );
  }

  if (command === 'rollback') {
    const invalidArgument = process.argv.slice(3).find((argument) =>
      argument !== rollbackArgument,
    );

    if (
      !rollbackArgument ||
      invalidArgument ||
      !/^--to=\d+$/.test(rollbackArgument)
    ) {
      throw new Error(
        'Usage: node scripts/migrate.cjs rollback --to=0001\n' +
        'npm run migrate:down -- --to=0001',
      );
    }
  }

  const client = createClient();

  try {
    await client.connect();
    await client.query('BEGIN');
    await client.query(
      'SELECT pg_advisory_xact_lock(hashtext($1))',
      [MIGRATION_LOCK_NAME],
    );
    await bootstrapLedger(client);

    if (command === 'up') {
      await runUp(client);
    } else {
      await runRollback(
        client,
        rollbackArgument,
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`Migration failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  hasLaterAppliedMigration,
  runRollback,
};
