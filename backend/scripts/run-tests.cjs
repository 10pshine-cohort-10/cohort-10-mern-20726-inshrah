require('../tests/test-bootstrap.cjs');

const { spawnSync } = require('child_process');
const path = require('path');
const getMochaExitCode = require('./mocha-exit-code.cjs');

const migration = spawnSync(
  process.execPath,
  [path.join(__dirname, 'migrate.cjs'), 'up'],
  {
    cwd: path.join(__dirname, '..'),
    env: process.env,
    stdio: 'inherit',
  },
);

if (migration.status !== 0) {
  process.exit(migration.status || 1);
}

const mocha = spawnSync(
  process.execPath,
  [
    path.join(__dirname, '..', 'node_modules', 'mocha', 'bin', 'mocha.js'),
    'tests/**/*.test.mjs',
  ],
  {
    cwd: path.join(__dirname, '..'),
    env: process.env,
    stdio: 'inherit',
  },
);

if (mocha.error) {
  console.error(`Unable to start Mocha: ${mocha.error.message}`);
} else if (!Number.isInteger(mocha.status) || mocha.status < 0) {
  console.error('Mocha did not return a valid exit status.');
}

process.exit(getMochaExitCode(mocha));
