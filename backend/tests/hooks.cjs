
require('./test-bootstrap.cjs');

const pool = require('../src/config/database');

exports.mochaHooks = {
  afterAll: async function () {
    await pool.end();
  },
};
