import './test-bootstrap.cjs';
import { createRequire } from 'node:module';
import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';

const require = createRequire(import.meta.url);

describe('Application security headers and CORS', function () {
  it('allows the local frontend origin', async function () {
    const response = await request(app)
      .get('/')
      .set('Origin', 'http://localhost:5173');

    expect(response.status).to.equal(200);
    expect(response.headers['access-control-allow-origin']).to.equal(
      'http://localhost:5173',
    );
  });

  it('allows the loopback frontend origin used by local development', async function () {
    const response = await request(app)
      .get('/')
      .set('Origin', 'http://127.0.0.1:5173');

    expect(response.status).to.equal(200);
    expect(response.headers['access-control-allow-origin']).to.equal(
      'http://127.0.0.1:5173',
    );
  });

  it('does not grant CORS access to an unconfigured origin', async function () {
    const response = await request(app)
      .get('/')
      .set('Origin', 'https://untrusted.example');

    expect(response.status).to.equal(200);
    expect(response.headers).not.to.have.property('access-control-allow-origin');
  });

  it('does not allow local frontend origins in production', async function () {
    const appPath = require.resolve('../src/app.js');
    const cachedAppModule = require.cache[appPath];
    const originalNodeEnv = process.env.NODE_ENV;

    try {
      process.env.NODE_ENV = 'production';
      delete require.cache[appPath];
      const productionApp = require('../src/app.js');

      for (const origin of [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
      ]) {
        const response = await request(productionApp)
          .get('/')
          .set('Origin', origin);

        expect(response.status).to.equal(200);
        expect(response.headers).not.to.have.property(
          'access-control-allow-origin',
        );
      }
    } finally {
      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }

      if (cachedAppModule) {
        require.cache[appPath] = cachedAppModule;
      } else {
        delete require.cache[appPath];
      }
    }
  });

  it('does not expose the Express X-Powered-By header', async function () {
    const response = await request(app).get('/');

    expect(response.status).to.equal(200);
    expect(response.headers).not.to.have.property('x-powered-by');
  });
});
