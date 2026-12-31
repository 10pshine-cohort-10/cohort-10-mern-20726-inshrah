import './test-bootstrap.cjs';
import { Writable } from 'node:stream';
import { expect } from 'chai';
import express from 'express';
import pinoHttp from 'pino-http';
import request from 'supertest';
import logger from '../src/config/logger.js';

describe('HTTP logging security', function () {
  it('redacts authentication headers and credentials from captured logs', async function () {
    const chunks = [];
    const captureStream = new Writable({
      write(chunk, encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      },
    });
    const captureLogger = logger.createLogger(captureStream);
    const app = express();

    app.use(express.json());
    app.use(pinoHttp({
      logger: captureLogger,
      serializers: {
        req: logger.serializeRequest,
      },
    }));
    app.post('/log-test', (req, res) => {
      res.status(200).json({ success: true });
    });

    await request(app)
      .post('/log-test?password=test-query-password&token=test-query-jwt')
      .set('Authorization', 'Bearer test-jwt-secret')
      .set('Cookie', 'session=test-cookie-secret')
      .send({
        password: 'test-password-secret',
        password_hash: 'test-password-hash-secret',
      })
      .expect(200);

    const capturedLogs = chunks.join('');

    expect(capturedLogs).to.include('POST');
    expect(capturedLogs).not.to.include('test-jwt-secret');
    expect(capturedLogs).not.to.include('test-cookie-secret');
    expect(capturedLogs).not.to.include('test-password-secret');
    expect(capturedLogs).not.to.include('test-password-hash-secret');
    expect(capturedLogs).not.to.include('test-query-password');
    expect(capturedLogs).not.to.include('test-query-jwt');
  });
});
