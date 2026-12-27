import './test-bootstrap.cjs';
import { createRequire } from 'node:module';
import { expect } from 'chai';
import getMochaExitCode from '../scripts/mocha-exit-code.cjs';

const require = createRequire(import.meta.url);
const fs = require('node:fs');
const {
  hasLaterAppliedMigration,
  runRollback,
} = require('../scripts/migrate.cjs');

describe('Mocha runner exit handling', function () {
  it('returns a non-zero status when Mocha fails to spawn or has no valid status', function () {
    expect(getMochaExitCode({ error: new Error('spawn failed'), status: null })).to.equal(1);
    expect(getMochaExitCode({ status: null })).to.equal(1);
    expect(getMochaExitCode({ status: undefined })).to.equal(1);
    expect(getMochaExitCode({ status: -1 })).to.equal(1);
  });

  it('preserves valid Mocha exit statuses', function () {
    expect(getMochaExitCode({ status: 0 })).to.equal(0);
    expect(getMochaExitCode({ status: 2 })).to.equal(2);
  });
});

describe('Migration rollback ordering', function () {
  it('guards trash-state and revoked-session data before feature rollback', function () {
    const featureRollback = fs.readFileSync(
      new URL('../migrations/0001_pr7_notes_features.down.sql', import.meta.url),
      'utf8',
    );
    const trashTokenRollback = fs.readFileSync(
      new URL('../migrations/0003_trash_occurrence_token.down.sql', import.meta.url),
      'utf8',
    );

    expect(featureRollback).to.match(/IF EXISTS\s*\(SELECT 1 FROM notes WHERE deleted_at IS NOT NULL\)/i);
    expect(featureRollback).to.match(/IF EXISTS\s*\(SELECT 1 FROM users WHERE token_version > 0\)/i);
    expect(trashTokenRollback).to.match(/IF EXISTS\s*\(SELECT 1 FROM notes WHERE deleted_at IS NOT NULL\)/i);
  });

  it('blocks rolling back an earlier migration before executing its down SQL', async function () {
    const queries = [];
    const client = {
      async query(sql) {
        queries.push(sql);
        if (sql === 'SELECT 1 FROM schema_migrations WHERE version = $1') {
          return { rowCount: 1 };
        }
        if (sql === 'SELECT version FROM schema_migrations') {
          return { rows: [{ version: '0001' }, { version: '0002' }] };
        }
        throw new Error(`Unexpected migration query: ${sql}`);
      },
    };

    let rollbackError;
    try {
      await runRollback(client, '0001');
    } catch (error) {
      rollbackError = error;
    }

    expect(rollbackError).to.be.instanceOf(Error);
    expect(rollbackError.message).to.include('a later migration is applied');
    expect(queries).not.to.include('DELETE FROM schema_migrations WHERE version = $1');
    expect(queries).to.have.length(2);
  });

  it('detects an earlier migration when a later one is applied', function () {
    expect(hasLaterAppliedMigration(['0001', '0002'], '0001')).to.equal(true);
  });

  it('allows rolling back the latest applied migration', function () {
    expect(hasLaterAppliedMigration(['0001', '0002'], '0002')).to.equal(false);
  });

  it('allows rolling back when no later migration is applied', function () {
    expect(hasLaterAppliedMigration(['0001'], '0001')).to.equal(false);
  });
});
